Every few months, a new benchmark or custom-chip paper claims a huge energy win for LLM inference. Most of the time, it's hard to tell what actually caused the gain. One run changes the hardware, quantization, and batch size all at once. Another estimates GPU power from rated TDP instead of measuring the board. One paper measures a single chip; another measures the whole rack.

**Ansen Shia** and I wanted to stop guessing and isolate each lever properly. So we ran some tests, a LOT of tests! All the code, configs, and raw logs live in [jpt](https://github.com/soumilbaldota/jpt).

---

## Why We Tested Batching First: Arithmetic Intensity

LLM inference has two very different phases. **Prefill** processes all prompt tokens in parallel, which keeps GPU matrix units busy. **Decode** generates one token at a time per request, and to produce that single token, every layer still has to stream its weights (and the KV cache) from off-chip memory.

The roofline model captures this with **arithmetic (operational) intensity**: how many floating-point operations you do per byte read from memory. For a dense linear layer with weights stored at `b_w` bytes each and a batch of `B` tokens, you do roughly `2BW` FLOPs while reading `b_w · W` bytes of weights:

```text
I_weights ≈ 2B / b_w  FLOPs/byte
```

That works out to roughly **`B` FLOPs/byte** in BF16 (`b_w = 2`), **`2B`** in FP8 (`b_w = 1`), and **`4B`** in INT4 (`b_w = 0.5`).

Every GPU has a crossover point called the **ridge point** (peak compute divided by memory bandwidth). For BF16 on an RTX A6000, that ridge sits around **200 FLOPs/byte**, and it's even higher on the L40 and L40S. At batch size 1, decode sits far below that ridge: tensor cores spend most of their time waiting for weights to arrive from GDDR6 while the board still burns static and memory power.

That's the exact reason we built the experiment around **batching** alongside precision and GPU choice. Raising `B` scales arithmetic intensity linearly without reading the weights any extra times, while lower precision shrinks `b_w` so each byte carries more useful work.

---

## Building a Harness That Doesn't Pollute the GPU

![Two-process harness: vLLM serves over HTTP while a separate Rust process reads NVML out-of-band without opening a CUDA context.](https://raw.githubusercontent.com/soumilbaldota/jpt/main/overleaf/figures/fig_methodology_hld.png)

Our first rule was simple: measuring energy should never add work to the GPU being measured.

So we split every job into two processes:
- The serving engine (**vLLM** by default) serves the model over HTTP.
- A separate **Rust** process drives closed-loop traffic and reads board energy out-of-band through **NVML**, without ever opening a CUDA context.

Every run recorded three independent energy views: a **Zeus** window, the raw **NVML cumulative energy counter**, and an integrated **100 ms power trace**. Any run where the counter and trace disagreed by more than 5%, or where token counts didn't match exactly, was rejected automatically instead of patched.

---

## The Bug We Almost Missed: Polling NVML Breaks the A6000

That cross-check paid for itself almost immediately.

NVML exposes two ways to measure energy: instantaneous **board power** (watts, which you integrate over time) and a **cumulative energy counter** (millijoules accrued since boot, where you subtract `end - start`). Under a steady load, those two numbers should match closely.

On the **RTX A6000**, the cumulative energy counter kept coming in lower than the integrated power trace, even during a completely steady matrix-multiply job pinned at the 300 W power cap. To isolate what was happening, we held the GPU workload identical for 20 seconds and changed only one variable: how often our harness read the energy counter during the window.

| Polling Frequency | Energy Counter Error (A6000) |
| --- | :---: |
| Window edges only (start & end) | **-0.2%** |
| Every 1 s | -1.3% |
| Every 100 ms | -11.1% |
| Every 10 ms | -65.0% |
| Every 1 ms | **-90.0%** |

The GPU was doing the exact same work at 300 W the entire time. Yet simply querying the energy counter more often made it silently drop more energy, losing **90%** at 1 ms polling. Neither the **L40S** nor the **RTX PRO 6000** (running the same driver version) showed any drop.

To be fair, we only saw this on the specific driver, firmware, and hardware stack installed on the **Insomnia** cluster, which was the only cluster we had access to and couldn't upgrade. Whether it's a broader A6000 firmware quirk or something specific to that environment, we had to work around it: reading the counter strictly at window edges eliminated the error completely and brought Zeus and the raw counter into tight agreement (median diff **0.057%** across all 756 main-grid runs).

If you profile LLM energy on an A6000 with a polling sidecar, it's worth checking your counter against an independent power trace first, because it will not throw an error while under-reporting.

![NVML step response and counter error vs. polling interval on the RTX A6000, L40S, and RTX PRO 6000.](https://raw.githubusercontent.com/soumilbaldota/jpt/main/overleaf/figures/app_sensor.png)

---

## What Actually Saves Energy Per Token?

![GPU energy per output token vs. batch size across all three GPUs, precisions, and both 8B models.](https://raw.githubusercontent.com/soumilbaldota/jpt/main/overleaf/figures/j_per_token_vs_batch.png)

![Worst-to-best J/token ratio for batching, precision, and GPU generation.](https://raw.githubusercontent.com/soumilbaldota/jpt/main/overleaf/figures/factor_summary.png)

Once the sensors were validated, the main-grid hierarchy was surprisingly clean:

| Lever (others held fixed) | J/token Reduction | Median |
| --- | :---: | :---: |
| **Batch size (1 to 64)** | **14× to 28×** | **18× to 19.7×** |
| **Precision (BF16 to INT4)** | 1.6× to 3.1× | ~2.3× |
| **GPU generation (A6000 to L40/L40S)** | 1.1× to 1.3× | ~1.2× |

Going from the worst corner (**RTX A6000, BF16, batch 1**) to the best (**L40S, INT4, batch 64**) cuts energy per output token by:
- **55.5×** on Llama-3-8B (`6.95` to **`0.125 J/token`**)
- **53.2×** on Granite-3.3-8B (`7.64` to **`0.144 J/token`**)

Using an exact log-space Shapley split, roughly **three-quarters** of that gain comes from batching, about a **fifth** from precision, and the small remainder from switching GPUs at fixed precision.

### Main Grid: Measured J/token (1,024 Prompt + 1,024 Output Tokens)

| Precision | Batch | Granite A6000 | Granite L40S | Granite L40 | Llama A6000 | Llama L40S | Llama L40 |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| BF16 | 1 | 7.64 | 6.32 | 6.47 | 6.95 | 6.19 | 5.95 |
| BF16 | 4 | 2.03 | 1.63 | 1.68 | 1.88 | 1.58 | 1.55 |
| BF16 | 16 | 0.639 | 0.530 | 0.561 | 0.582 | 0.507 | 0.509 |
| BF16 | 28 | 0.441 | 0.391 | 0.422 | 0.387 | 0.366 | 0.379 |
| BF16 | 64 | 0.293 | 0.267 | 0.283 | 0.251 | 0.235 | 0.246 |
| FP8 | 1 | 4.29 | 3.52 | 3.58 | 3.99 | 3.52 | 3.51 |
| FP8 | 4 | 1.21 | 1.00 | 1.01 | 1.11 | 0.974 | 0.978 |
| FP8 | 16 | 0.430 | 0.344 | 0.356 | 0.380 | 0.327 | 0.334 |
| FP8 | 28 | 0.320 | 0.262 | 0.273 | 0.279 | 0.243 | 0.249 |
| FP8 | 64 | 0.238 | 0.194 | 0.206 | 0.202 | 0.175 | 0.183 |
| INT4 | 1 | 2.66 | 2.14 | 2.07 | 2.61 | 2.06 | 2.12 |
| INT4 | 4 | 0.753 | 0.616 | 0.601 | 0.725 | 0.570 | 0.595 |
| INT4 | 16 | 0.275 | 0.238 | 0.241 | 0.254 | 0.215 | 0.227 |
| INT4 | 28 | 0.216 | 0.192 | 0.190 | 0.196 | 0.168 | 0.172 |
| INT4 | 64 | 0.172 | 0.144 | 0.146 | 0.154 | 0.125 | 0.129 |

### Shapley Decomposition (From A6000, BF16, Batch 1)

| Model | Best Target | Total | GPU | Precision | Batch |
| --- | --- | :---: | :---: | :---: | :---: |
| Llama-3-8B | L40S, INT4, b64 | **55.5×** | 1.17× | 2.23× | 21.3× |
| Llama-3-8B | L40, INT4, b64 | 53.9× | 1.16× | 2.22× | 21.0× |
| Granite-3.3-8B | L40S, INT4, b64 | **53.2×** | 1.19× | 2.29× | 19.5× |
| Granite-3.3-8B | L40, INT4, b64 | 52.3× | 1.17× | 2.34× | 19.1× |

### Accuracy Check (lm-evaluation-harness)

| Model | Precision | GPU | GSM8K | ARC-C | HellaSwag | MMLU |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| Granite | BF16 | L40 | 65.0% | 66.7% | 84.6% | 65.0% |
| Granite | FP8 | L40S | 68.8% | 66.5% | 84.3% | 64.7% |
| Granite | INT4 | L40S | 62.8% | 65.2% | 83.8% | 61.6% |
| Llama | BF16 | L40S | 47.8% | 58.7% | 81.9% | 65.5% |
| Llama | FP8 | L40S | 47.2% | 59.2% | 81.8% | 65.3% |
| Llama | INT4 | A6000 | 42.3% | 56.3% | 80.6% | 63.2% |

Why does this happen? During autoregressive decode, every step streams the model weights from off-chip memory just to emit one token per request. At small batches, the GPU is starved for memory bandwidth while tensor cores sit idle. **Batching** amortizes each weight read across dozens of concurrent requests and pushes arithmetic intensity toward the hardware ridge point. **Quantization** helps most at small batches (nearly 3× on INT4 at batch 1 vs. under 2× at batch 64), and our accuracy checks showed **FP8** matches BF16 within noise across benchmarks while **INT4** trades noticeable accuracy on multi-step math (**GSM8K**).

---

## Where the Rules Hold (and Where They Break)

![Sparse MoE Qwen3-30B-A3B vs. dense Llama-3-8B energy per token.](https://raw.githubusercontent.com/soumilbaldota/jpt/main/overleaf/figures/e11_moe.png)

![Decode J/token across vLLM, SGLang, and llama.cpp on identical BF16 weights.](https://raw.githubusercontent.com/soumilbaldota/jpt/main/overleaf/figures/e13_engines.png)

A clean fixed-shape grid tells you the physics. Our extensions (`E7` to `E13`) showed what happens once real traffic shows up:

- **Batching needs demand:** Under open-loop Poisson arrivals, a lightly loaded GPU (1/16 of capacity) spends **8.9× to 12×** more J/token because static board power keeps running between sparse requests.
- **Latency caps link precision and batching:** Under a strict **25 ms p90 TPOT** target, BF16 can barely batch at all. INT4 fits much larger batches inside the same latency budget, so most of its energy win comes indirectly through higher concurrency.
- **MoE flips at moderate batches:** `Qwen3-30B-A3B` beats dense Llama-3-8B at batch 1 (**0.45× to 0.63×** energy) because each token only hits a subset of experts. By batch 4 to 16, different tokens in the same step wake up nearly all 30.5B parameters, and the MoE model becomes **1.33× to 1.50×** *more* expensive per token than dense Llama.
- **Serving engines matter on small models:** `vLLM`, `SGLang`, and `llama.cpp` all get strong batching gains on Llama-3-8B. On smaller Qwen2.5 models, though, both `SGLang` and `llama.cpp` stalled at high batch until we fixed host-side overhead (extending SGLang's CUDA graphs to batch 64, and moving llama.cpp's token sampling to the GPU).

### Serving Engine Comparison (BF16, L40S)

| Model | Engine | b1 J/token | b64 J/token | b1/b64 Gain | vs. vLLM (b64) |
| --- | --- | :---: | :---: | :---: | :---: |
| Llama-3-8B | vLLM | 6.19 | 0.235 | 26.3× | 1.00× |
| Llama-3-8B | SGLang | 6.20 | 0.228 | 27.1× | 0.97× |
| Llama-3-8B | llama.cpp | 5.81 | 0.285 | 20.4× | 1.21× |
| Qwen2.5-0.5B | vLLM | 0.474 | 0.0200 | 23.7× | 1.00× |
| Qwen2.5-0.5B | SGLang | 0.458 | 0.0288 | 15.9× | 1.44× |
| Qwen2.5-0.5B | llama.cpp | 0.658 | 0.157 | 4.19× | **7.86×** |
| Qwen2.5-1.5B | vLLM | 1.36 | 0.0501 | 27.0× | 1.00× |
| Qwen2.5-1.5B | SGLang | 1.33 | 0.0509 | 26.1× | 1.02× |
| Qwen2.5-1.5B | llama.cpp | 1.51 | 0.186 | 8.13× | **3.71×** |

### Latency-Constrained J/token (p90 TPOT Caps, L40S)

| Model | BF16 @25ms | INT4 @25ms | BF16 @50ms | INT4 @50ms |
| --- | :---: | :---: | :---: | :---: |
| Granite-3.3-8B | 6.32 (b1) | **0.192 (b28)** | 0.391 (b28) | **0.144 (b64)** |
| Llama-3-8B | 1.58 (b4) | **0.125 (b64)** | 0.235 (b64) | **0.125 (b64)** |

### TDP vs. Measured Board Power

| GPU | Rated TDP | Batch 1 Share | Batch 64 Share | Max TDP Overestimate |
| --- | :---: | :---: | :---: | :---: |
| RTX A6000 | 300 W | 99-99% | 99-100% | 1.01× |
| L40 | 300 W | 78-92% | 97-100% | 1.29× |
| L40S | 350 W | 67-80% | 84-95% | **1.50×** |

---

## Reading Published Accelerator Claims With a Grain of Salt

![Published accelerator J/token figures placed next to closest measured GPU runs (log scale).](https://raw.githubusercontent.com/soumilbaldota/jpt/main/overleaf/figures/q2_comparison.png)

We also placed every convertible published figure for systems like **NorthPole** and **WaferLLM** next to our closest measured GPU run without rescaling anything. Every single convertible number landed within an order of magnitude of a batched, low-precision GPU.

The gaps that looked dramatic at first almost always came down to four setup differences:
1. **Measurement boundary** (chip vs. board vs. full server vs. facility cooling).
2. **Measured power vs. rated TDP** (the A6000 stays pinned near 99-100% of TDP, while the L40S runs at 67-80% at batch 1, so TDP estimates overstate L40S energy by up to **1.50×**).
3. **Batch size** on each side (comparing a single batched system against an unbatched multi-GPU cluster skews ratios heavily).
4. **Model size and precision** (3B W4A4 vs. 8B BF16).

If there's one takeaway from nearly 3,000 GPU runs, it's this: before worrying about the next chip generation, check whether your serving stack is actually keeping the GPU busy, verify your power sensor, and read every headline J/token number alongside its batch size and measurement boundary.
