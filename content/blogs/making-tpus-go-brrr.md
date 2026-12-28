Serving LLMs on Google TPUs feels backwards if you are used to GPUs.

On a GPU, you assemble whatever batch size shows up and launch a kernel. On a TPU, XLA wants fixed tensor shapes ahead of time, so engines like vLLM-TPU precompile a small menu of batch sizes called **token buckets**. Every serving step gets padded up to the smallest bucket that fits.

Below a hardware crossover (the **ridge**, roughly 256 tokens on TPU v5e), loading model weights dominates step time, so extra tokens are nearly free. That meant speculative decoding should have sailed right through low-concurrency batches.

Instead, throughput collapsed well before 256 tokens.

[**Radoslav Kolev**](https://www.linkedin.com/in/radoslavkolev1/), [**Innokentiy Kaurov**](https://www.linkedin.com/in/innokentiy-kaurov/), **Nikolaos Balassis**, and I traced it down with XProf and built **SnugTPU**, a three-layer fix for padding on TPUs.

---

## The Hidden Culprit: Attention Padding

When we turned on XProf, the default Ragged Paged Attention (RPA) kernel was burning **over half of device time** doing math on empty padding tokens.

Why? Because in a mixed batch with large buckets, stock RPA puts every multi-token request into a 128-token query block. That is fine for a 500-token prompt. It is brutal for a speculative verifier that only has 16 real tokens: the other **112 tokens** are pure empty air, and the TPU still computes attention scores and KV-cache reads for all of them.

---

## Layer 1: Skip the Empty Sub-Chunks

Shrinking every block globally to 32 tokens fixes speculative verifiers, but it tanks long prompts because you reload the KV cache four times as often.

So we patched the attention kernel to get both:
- **Full prompt blocks stay wide** (128 tokens) to keep KV-cache reuse fast.
- **Partial blocks split into 32-token sub-chunks** and skip any chunk that is pure padding directly on device.

Same compiled shapes, all upstream correctness tests passing, and speculative verification latency drops over 4x without slowing down long prompts.

---

## Layer 2: Pick Better Buckets

Once attention padding was out of the way, the remaining waste was rounding steps up to the next power-of-two bucket. A 1,100-token prompt landing in a 2,048-token bucket wastes almost half the dense step.

Keeping dozens of extra buckets in HBM eats memory away from the KV cache, so we ran a tiny sliding-window dynamic program over recent requests to pick the best fixed-size bucket menu for the current traffic. It loads previously compiled buckets asynchronously from disk cache in the background, cutting time to first token noticeably (up to ~15% on v5e and ~12% on v6e) without compiling extra slots.

---

## Layer 3: Allocate Drafts Around the Ridge

With padding cleaned up, one knob remained: how many speculative draft tokens to verify per request.

A longer draft (`k=15`) wins when concurrency is low and everything fits below the ridge. Push concurrency higher and `k=15` spills into the compute-bound 256-token bucket, flipping from a win to a loss. Meanwhile, a shorter draft (`k=7`) leaves free throughput on the table when the room isn't full.

Our scheduler wrapper tracks each request's recent acceptance rate with a lightweight moving average, starts everyone at `7`, and greedily upgrades the highest-confidence requests to `15` as long as the step stays inside the pre-ridge bucket. Across our workloads, that cut worst-case throughput loss by more than half.

---

## Takeaway

On TPUs, kernel tiling, compiled shapes, and speculative scheduling are tightly linked. Fixing one layer in isolation backfires when padding is hiding underneath it. Once we stopped paying for empty air inside the attention block, the rest of the system finally behaved like the roofline said it should.
