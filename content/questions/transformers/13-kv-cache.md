---
id: transformers-kv-cache
title: What is the KV cache, and why is LLM decoding limited by memory bandwidth rather than GPU compute?
followUps:
  - q: Why does the cache store keys and values but not queries?
    a: >-
      A past token's query was only needed to compute that token's own output, which is already done. Future tokens
      compare their new queries against past keys and read past values, so only K and V are ever reused.
  - q: How does batching raise throughput if each request still needs its own KV cache?
    a: >-
      The weights are read once per step and shared by every sequence in the batch, so tokens per weight read grow
      with batch size until the GPU becomes compute-bound or runs out of memory. KV reads still scale per sequence,
      which is why cache memory usually caps the batch size.
  - q: What is prefix caching and when does it pay off?
    a: >-
      Reusing the KV cache of a shared prompt prefix, such as a long system prompt, few-shot examples or a document,
      across requests so its prefill isn't repeated. It cuts time to first token and cost for chat apps and for many
      questions about the same document; vLLM and SGLang support it, and hosted APIs sell it as prompt caching.
difficulty: hard
tags: [performance, memory, caching, senior]
order: 13
answer: >-
  During generation each new token needs only its own query, but it attends to the keys and values of every earlier
  token. Those keys and values never change once computed, so the model stores them per layer in a KV cache, and each
  step computes K and V for the one new token instead of reprocessing the whole prefix. The catch is memory: the cache
  grows linearly with sequence length and batch size, and for long contexts it can outgrow the weights. Decoding is
  memory-bandwidth bound because every step must read all the weights and the whole cache from GPU memory to produce a
  single token per sequence, doing only about one or two FLOPs per byte loaded, far below what the compute units could
  handle. That's why batching, GQA, quantisation and paged KV memory matter more for throughput than raw FLOPs.
---

### Without and with the cache

| | Without cache | With cache |
| --- | --- | --- |
| Each step computes | K and V for the whole prefix again | K and V for the new token only |
| Attention work per step | the full prefix × prefix block | one query row against the cached keys |
| Memory | no growth | grows linearly with tokens |

Transformers' `generate` uses the cache by default. It is for inference only; training processes whole sequences in parallel.

### Two phases of inference

| Phase | Work | Bottleneck | User-facing metric |
| --- | --- | --- | --- |
| Prefill | process the whole prompt in parallel and fill the cache | compute | time to first token (TTFT) |
| Decode | one token per sequence per step | memory bandwidth | time per output token (TPOT) |

### Sizing the cache

```text title="KV-cache size per token"
bytes per token = 2 (K and V) × layers × KV heads × head_dim × bytes per value

Llama 2 7B (32 layers, 32 KV heads, head_dim 128, fp16)
  2 × 32 × 32 × 128 × 2 = 524,288 bytes = 0.5 MiB per token
  4,096 tokens = 2 GiB per sequence; a batch of 16 = 32 GiB

Llama 3 8B (32 layers, 8 KV heads via GQA, head_dim 128, bf16)
  2 × 32 × 8 × 128 × 2 = 131,072 bytes = 128 KiB per token
  8,192 tokens = 1 GiB per sequence
```

The 7B model's weights are about 13.5 GB in fp16, so a batch of long conversations easily needs more memory for the cache than for the model.

### Why decoding is bandwidth-bound

```text title="Back-of-envelope for a 7B model at batch size 1"
weights read per step       ≈ 14 GB (7B params × 2 bytes)
GPU memory bandwidth        ≈ 2 TB/s (A100 80GB class)
time just to read weights   ≈ 7 ms per step  →  at most ~140 tokens/s

FLOPs per step              ≈ 2 × 7B = 14 GFLOPs
at ~300 TFLOPS dense bf16   ≈ 0.05 ms  →  compute units mostly idle
```

Each weight loaded is used for just one multiply-add per sequence. Batching lets one weight read serve many sequences, which is the single biggest throughput lever.

### Making the cache cheaper

- **Continuous batching** keeps many sequences decoding together.
- **GQA or MQA** cut the number of KV heads (4× smaller for Llama 3 8B than full multi-head would be).
- **KV quantisation** stores the cache in 8 or 4 bits.
- **PagedAttention** (vLLM) allocates the cache in fixed-size blocks, like OS memory pages, so there is almost no fragmentation and shared prefixes can share blocks.
- **Speculative decoding** has a small draft model propose several tokens that the big model verifies in one pass, so one weight read yields several tokens.
- In Transformers, a fixed-size static cache (`cache_implementation="static"`) makes generation compatible with `torch.compile`.
