---
id: transformers-long-context-attention
title: Attention is quadratic in sequence length. What does that cost in practice, and how do FlashAttention and sliding windows help?
followUps:
  - q: Does FlashAttention change the model's outputs?
    a: >-
      No. It computes exact attention, so results match the standard implementation up to floating-point rounding. That
      is why you can switch it on for an existing checkpoint without retraining, unlike sliding-window attention, which
      the model has to be trained with.
  - q: If FlashAttention makes memory linear, why is long-context inference still expensive?
    a: >-
      Prefill compute is still quadratic in prompt length, so time to first token grows quickly. The KV cache also grows
      linearly with context for every concurrent request and soon dominates GPU memory, which caps the batch size.
  - q: Why can't you just switch a fully trained model to sliding-window attention?
    a: >-
      The model learned to rely on direct links to distant tokens; cutting them changes the function and degrades
      quality. The window size and pattern have to be part of training, or at least of a substantial fine-tune.
difficulty: hard
tags: [performance, memory, senior]
order: 12
answer: >-
  Every token attends to every other token, so each head builds an `n × n` score matrix and the compute is `O(n²·d)`:
  doubling the context roughly quadruples the attention work, and a naive implementation also stores that matrix in
  GPU memory. FlashAttention keeps the exact same maths but computes attention in tiles inside fast on-chip memory with
  an online softmax, so the full matrix is never written out; memory becomes linear in `n` and it runs much faster
  because it cuts memory traffic, though the FLOPs are still quadratic. Sliding-window and sparse attention change the
  maths instead: each token attends only to a local window, plus perhaps a few global tokens, which makes the cost
  linear in `n` at the price of no direct long-range links within one layer. For long documents I'd also ask whether
  everything needs to be in context, because retrieval often beats stuffing in 100K tokens.
---

### How big the matrix gets

Scores in fp16, **one head, one layer, one sequence**:

| Sequence length | `n × n` matrix |
| --- | --- |
| 4,096 | 32 MiB |
| 32,768 | 2 GiB |
| 131,072 | 32 GiB |

Multiply by heads, layers you keep for backprop, and batch size, and naive attention runs out of memory long before the weights do.

### FlashAttention: same maths, less memory traffic

A GPU has a large, slow main memory (HBM) and a tiny, fast on-chip memory (SRAM). Standard attention writes the `n × n` scores to HBM, reads them back for softmax, writes the probabilities, and reads them again to multiply by V, so it is limited by memory traffic. FlashAttention:

- splits Q, K and V into blocks that fit in SRAM;
- computes softmax incrementally, keeping a running max and sum per row (online softmax);
- recomputes blocks in the backward pass instead of storing the full matrix.

The result is exact attention with memory linear in `n` and large speed-ups. FlashAttention-2 improved parallelism, and FlashAttention-3 targets Hopper GPUs with asynchrony and FP8.

```python title="Choosing an attention backend in Transformers"
from transformers import AutoModelForCausalLM

model = AutoModelForCausalLM.from_pretrained(
    "meta-llama/Llama-3.2-1B",
    dtype="auto",
    attn_implementation="flash_attention_2",
)
```

`"sdpa"` (PyTorch's fused `scaled_dot_product_attention`, which picks a FlashAttention-style kernel when it can) is the default when you don't specify one.

### Changing the attention pattern

| Approach | Each token attends to | Cost | Examples |
| --- | --- | --- | --- |
| Full attention | all tokens (or all earlier ones) | `O(n²)` | GPT, BERT, most LLMs |
| Sliding window | the last `w` tokens | `O(n·w)` | Mistral 7B (`w` = 4,096) |
| Local + global | a window plus a few global tokens | about `O(n·w)` | Longformer, BigBird (adds random links) |
| Interleaved | some layers local, some full | in between | Gemma 2 and 3 |

Windows stack: with 32 layers and a 4,096 window, information can travel about 131K tokens through the network, even though no single layer looks that far.

### Other levers

- **GQA and MQA** shrink the KV cache that long contexts fill.
- **KV-cache quantisation** stores past keys and values in 8 or 4 bits.
- **Context parallelism** (ring attention) splits one long sequence across GPUs.
- **Retrieval** puts only the relevant chunks in context. Models also tend to use information at the start and end of a long prompt better than the middle.
