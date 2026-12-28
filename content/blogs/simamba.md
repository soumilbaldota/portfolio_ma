**Ansen Shia**, [**David Zhang**](https://www.linkedin.com/in/dwzhang0/), and I wanted to answer a simple question about state space models: if Mamba uses a trapezoid-style update to move its recurrent state forward, what happens if we swap in a higher-order Simpson-style update instead?

We built **Simamba** ([simamba](https://github.com/hpmls26/simamba)) to test it on 10M-parameter language models trained on SlimPajama using a single Tesla V100. The short answer: it trained stably once we tamed the gradients, but it didn't beat Mamba-2 or our matched trapezoid baseline.

---

## Why Simpson's Rule Was Worth Testing

![Quadrature intuition: Euler, trapezoid, and Simpson discretization comparison.](/blog-assets/simamba/discretization_comparison.png)

In simplified continuous time, an SSM layer updates a recurrent state `h(t)` driven by a forcing term `B(t)x(t)`:

- **Euler** approximates the step integral using only the left endpoint.
- **Trapezoid** averages the two endpoints.
- **Simpson's rule** adds midpoint/curvature information, which gives a higher-order approximation for smooth functions.

In our Mamba-3-style SISO path, the state matrix is driven by token-dependent outer products `v_t · k_tᵀ`. To keep the recurrence strictly causal (no peeking at future tokens), Simamba builds a learned **width-3 history-only correction** with coefficients `γ₀,ₜ`, `γ₁,ₜ`, and a **negative lag-2 term** `γ₂,ₜ`:

```text
H_t = α_t · H_{t-1} + γ_{0,t}(v_t · k_tᵀ) + γ_{1,t}(v_{t-1} · k_{t-1}ᵀ) + γ_{2,t}(v_{t-2} · k_{t-2}ᵀ)
```

To isolate discretization cleanly (instead of only comparing against stock Mamba-2, which also adds a causal local convolution), we built a **matched trapezoid baseline** with the exact same projections, rotary state, biases, skip path, and output head.

---

## What Overhead It Added

![Smoothed pre-clip gradient norms for Simpson vs. trapezoid and Mamba-2.](/blog-assets/simamba/wandb_main_500m_grad_norm.png)

![Median tail training throughput on Tesla V100.](/blog-assets/simamba/wandb_training_throughput.png)

Adding the width-3 Simpson update wasn't free:

- **Training throughput dropped ~22%:** in the 500M+ token runs, both Simpson variants ran at **12.5k to 12.6k tok/s** compared to **16.1k tok/s** for Mamba-2 and **16.3k tok/s** for matched trapezoid.
- **Noisier gradients:** median tail pre-clip gradient norms jumped to **5.16 to 5.77** for Simpson vs. **2.50** for matched trapezoid and **3.32** for Mamba-2. Early runs even hit nonfinite gradients before warmup ended until we switched to fp32 parameter storage, cosine decay, lower peak LR, and a coefficient logit offset that starts the lag-2 term near zero.
- **Prefill kernel bottleneck:** in the original repository benchmark (`B4/P1024/G256`), decode latency was close to Mamba-3 (**0.0173 ms/tok** vs. **0.0160 ms/tok**, just 1.08× slower), **but original prefill was 410.7× slower** (`353.31 ms` vs. `0.86 ms`). We later wrote a forward-only improved prefill kernel that cut isolated SISO kernel time from `7.034 ms` down to **`0.453 ms`** (even faster than the profiled Mamba-3 kernel's `0.811 ms`, raising L1/TEX hit rate to **86.76%**).

---

## What Gains We Saw

Not everything went against Simamba:

- **Lower peak GPU memory in vLLM:** our exported improved Simamba checkpoint used **0.48× to 0.62×** the peak GPU memory of exported Mamba-2.
- **Fast repeated-prefix TTFT with prefix caching:** on repeated-prefix prompts with caching enabled, Simamba's TTFT dropped from `29.05 ms` to **`7.47 ms`** (faster than Mamba-2's `19.95 ms`).
- **Slightly better best checkpoint than trapezoid in the long run:** with midpoint control enabled, Simamba reached **4.9178** best validation loss vs. **4.9326** for matched trapezoid (though at different token budgets: 582M vs. 500M seen tokens).
- **Strong isolated kernel profile:** the improved forward-only prefill kernel cut DRAM throughput to **3.77%** and reduced NVTX region time from `8.457 ms` to **`0.937 ms`** at `B=2, L=256, H=32, d=64`.

---

## What Losses and Tradeoffs Showed Up

![Validation loss across the long-run 500M+ token comparison.](/blog-assets/simamba/wandb_main_500m_val_loss.png)

![Equal-budget 50M-token discretization ablation.](/blog-assets/simamba/wandb_50m_discretization_val_loss.png)

When we kept the comparison strict and equal-budget, the core result was clear:

### Long-Run 500M+ Token Comparison

| Model | Best Val Loss | Seen Tokens | Last Val Loss | Tok/s | Median Grad Norm |
| --- | :---: | :---: | :---: | :---: | :---: |
| **Mamba-2** | **4.8625** | 999M | **4.8625** | 16.1k | 3.32 |
| Simamba Simpson | 4.9319 | 729M | 4.9671 | 12.5k | 5.77 |
| Simamba Simpson+midpoint | 4.9178 | 582M | 4.9889 | 12.6k | 5.16 |
| Simamba trapezoid | 4.9326 | 500M | 4.9326 | **16.3k** | **2.50** |

### Matched 50M-Token Discretization Ablation

| Variant | Best/Final Val Loss | Last Train Loss |
| --- | :---: | :---: |
| **Trapezoid** | **5.8195** | **5.6111** |
| Simpson low-control | 5.8929 | 5.6995 |
| Simpson default | 5.9178 | 5.7161 |

### Local-Convolution Control (50M Tokens)

We also caught an important confound: Mamba-2 includes a depthwise causal convolution before the SSM update, which Simamba originally omitted. Adding local conv (`dconv=4`) helped both Simpson and trapezoid, and **trapezoid nearly matched Mamba-2** (`5.8469` vs. `5.8425`), while Simpson still trailed (`5.8793` to `5.8890`).

### Serving Throughput Tradeoff (vLLM)

| Prompt | Cache | Mamba-2 tok/s | Simamba tok/s | Mem Ratio | Mamba-2 TTFT | Simamba TTFT |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| Normal | off | 344.1 | 298.1 | 0.62× | 23.25 ms | 28.93 ms |
| Normal | on | 350.3 | **131.4** | **0.48×** | 23.96 ms | 137.68 ms |
| Repeated | off | 350.2 | 256.8 | 0.62× | 23.40 ms | 29.05 ms |
| Repeated | on | 365.2 | 288.2 | **0.48×** | 19.95 ms | **7.47 ms** |

---

## Why It Didn't Win (and What We Took Away)

Three things worked against Simpson here:
1. **Language isn't smooth.** Simpson's higher-order quadrature theorem assumes smooth forcing functions, whereas token-driven `v_t k_t^T` updates jump sharply from token to token.
2. **The negative lag-2 term hurts optimization.** Subtracting a lagged update creates cancellation and noisier pre-clip gradients early in training, even with midpoint gating and logit offsets.
3. **Architecture confounds matter.** Checking `dconv` proved that part of Mamba-2's gap came from local feature mixing rather than discretization alone.

It wasn't the headline "we beat Mamba-2" win everyone hopes for when starting a project. Still, building a clean ablation, finding a real confound, fixing an isolated kernel bottleneck by 15.5× in GPU time, and publishing an honest negative result taught us far more about systems and optimization than chasing a noisy lucky seed would have.
