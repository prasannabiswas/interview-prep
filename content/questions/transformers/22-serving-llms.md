---
id: transformers-serving-llms
title: How would you serve an open-weight LLM to thousands of users, and how do you trade latency against throughput?
followUps:
  - q: Why is a plain `generate()` loop behind FastAPI a poor production server?
    a: >-
      It handles requests one at a time or in static batches, reserves a contiguous KV cache per request that wastes
      memory, and has no scheduler, so GPU utilisation is low and latency spikes under load. Inference engines exist to
      solve exactly this with continuous batching and paged KV memory.
  - q: When does speculative decoding help, and when doesn't it?
    a: >-
      It helps at low batch sizes, where decoding is bandwidth-bound: a small draft model proposes several tokens and
      the large model verifies them in one forward pass, producing several tokens per weight read with the same output
      distribution. At high batch sizes the GPU is already busy, so the gain shrinks or turns negative.
  - q: How do you size GPUs for a target load?
    a: >-
      Start from weight memory plus KV cache per concurrent sequence to get the maximum concurrency per GPU. Then
      load-test with realistic prompt and output length distributions to find the throughput that still meets your p95
      TTFT and TPOT targets, and divide expected peak demand by that number, with headroom.
difficulty: hard
tags: [performance, architecture, senior]
order: 22
answer: >-
  I wouldn't serve it from a plain `model.generate` loop; I'd use an inference engine such as vLLM or SGLang, which
  provide continuous batching, paged KV-cache memory, prefix caching, quantised kernels, tensor parallelism and an
  OpenAI-compatible API. Continuous batching adds and removes requests at every decoding step, so the GPU stays busy
  and short requests don't wait for long ones. The core trade-off is that bigger batches raise total tokens per second
  but slow each user's tokens and their time to first token, so I'd set limits from an SLO such as p95 time to first
  token and time per output token, and scale replicas when queues grow. I'd also stream tokens, cap output length and
  choose the smallest model and quantisation that passes evaluation. Hugging Face's own TGI server is now in
  maintenance mode, and its docs point new deployments to vLLM or SGLang.
---

### What to measure

| Metric | Meaning | Driven by |
| --- | --- | --- |
| TTFT | time to first token | queueing and prefill (prompt length) |
| TPOT / inter-token latency | time per output token | decode speed, batch size, model size |
| End-to-end latency | TTFT + TPOT × output tokens | all of the above |
| Throughput | output tokens per second across all users | batching, KV memory |
| Goodput | requests per second that still meet the SLO | the number that matters for capacity |

### Why batching is the main lever

Decoding is memory-bandwidth bound, so one read of the weights can serve every sequence in the batch. Static batching waits to fill a batch and then holds everyone until the longest request finishes. **Continuous batching** schedules at every step: finished sequences leave, waiting ones join, and the GPU stays full.

**PagedAttention** (vLLM) stores the KV cache in fixed-size blocks allocated on demand, like OS memory pages. The vLLM paper reports that earlier systems wasted 60–80% of KV memory to fragmentation and over-reservation, against under 4% for vLLM, which allows far more concurrent sequences and 2–4× higher throughput at the same latency.

### A typical architecture

```text title="Serving path"
client ── HTTPS + streaming ──▶ API gateway (auth, rate limits, quotas)
                                     │
                                     ▼
                       router / load balancer (prefix-aware if possible)
                                     │
                 ┌───────────────────┼───────────────────┐
                 ▼                   ▼                   ▼
           vLLM replica         vLLM replica        vLLM replica     (1–N GPUs each)
                                     │
               metrics: TTFT, TPOT, queue depth, KV usage ──▶ autoscaler
```

### Starting a server and calling it

```bash title="Launch an OpenAI-compatible server"
vllm serve Qwen/Qwen2.5-7B-Instruct --max-model-len 8192 --gpu-memory-utilization 0.90
```

```python title="Streaming from the OpenAI-compatible endpoint"
from openai import OpenAI

client = OpenAI(base_url="http://localhost:8000/v1", api_key="not-needed-locally")
stream = client.chat.completions.create(
    model="Qwen/Qwen2.5-7B-Instruct",
    messages=[{"role": "user", "content": "Summarise our refund policy in two lines."}],
    max_tokens=200,
    stream=True,
)
for chunk in stream:
    print(chunk.choices[0].delta.content or "", end="", flush=True)
```

### Levers and their costs

| Lever | Helps | Costs |
| --- | --- | --- |
| More concurrency per replica | throughput | per-user latency |
| Quantisation (AWQ, GPTQ, FP8) | memory, decode speed | a little accuracy |
| Tensor parallelism | fits big models, lowers latency | more GPUs, inter-GPU traffic |
| Prefix caching | TTFT for shared system prompts | cache memory |
| Speculative decoding | latency at low batch | draft-model compute, less gain at high batch |
| Chunked prefill | keeps TPOT steady when long prompts arrive | slightly higher TTFT |
| Output-length caps | tail latency and cost | truncated answers |
| A smaller or distilled model | everything | quality, so prove it on your evaluation set |

### Pitfalls

- Benchmarking one request at a time tells you nothing about behaviour under load; replay realistic traffic.
- Setting `--max-model-len` far above real needs reserves KV memory you will never use and lowers concurrency.
- Loading 15+ GB of weights makes cold starts slow; keep warm replicas and scale on queue depth, not CPU.
- A few very long prompts can starve everyone else; chunked prefill or separate pools for long requests help.
