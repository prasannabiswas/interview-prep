---
id: transformers-mixture-of-experts
title: Mixtral 8x7B has about 47B parameters but runs at roughly the cost of a 13B model. How does Mixture of Experts make that possible?
followUps:
  - q: Does each expert specialise in a topic like maths or code?
    a: >-
      Mostly no. The Mixtral authors found no obvious topic-based routing; assignment follows token-level and
      syntactic patterns, and consecutive tokens often go to the same expert. Experts are a way to add capacity, not a
      set of named specialists.
  - q: Why do MoE models need load balancing during training?
    a: >-
      Without it the router can collapse onto a few experts, which improve because they get more traffic, leaving the
      others undertrained and overloading some GPUs. An auxiliary balancing loss, or bias adjustments as in DeepSeek-V3,
      pushes traffic towards an even spread.
  - q: Is an MoE model cheaper to serve than a dense model of similar quality?
    a: >-
      Compute per token is lower, but memory isn't: all experts must be loaded, often across several GPUs, and at large
      batches tokens hit most experts anyway. It pays off for high-throughput serving with enough GPUs; on one small GPU
      a dense model is usually simpler and cheaper.
difficulty: hard
tags: [architecture, performance, senior]
order: 23
answer: >-
  In a Mixture-of-Experts transformer, the feed-forward layer in each block is replaced by several expert FFNs plus a
  small router that, for every token, picks the top few experts and mixes their outputs using the router's weights.
  Mixtral 8x7B has 8 experts per layer and sends each token to 2, so it holds 46.7B parameters but uses only about
  12.9B per token; the attention layers are shared, which is why the total isn't 8 × 7B. Compute per token is therefore
  close to a 13B dense model while total capacity is much larger. The catch is memory: every expert must still be
  loaded, so it needs the GPU memory of a 47B model, and training needs load balancing so the router doesn't send
  everything to a few experts.
---

### Dense versus MoE block

```text title="Where the experts sit"
Dense block:  x → Attention → FFN → out
MoE block:    x → Attention → Router(x) picks top-2 of [FFN_1 … FFN_8] → weighted sum → out
```

Only the FFN is replicated. Attention, embeddings and norms are shared by all tokens.

### Real numbers

| Model | Total parameters | Active per token | Experts per MoE layer | Experts per token |
| --- | --- | --- | --- | --- |
| Mixtral 8x7B | 46.7B | 12.9B | 8 | 2 |
| DeepSeek-V3 | 671B | 37B | 1 shared + 256 routed | shared + 8 routed |

### The router in code

```python title="Top-2 routing for one MoE layer"
import torch
from torch import nn

d_model, n_experts, top_k = 512, 8, 2
router = nn.Linear(d_model, n_experts, bias=False)
experts = nn.ModuleList(
    nn.Sequential(nn.Linear(d_model, 4 * d_model), nn.SiLU(), nn.Linear(4 * d_model, d_model))
    for _ in range(n_experts)
)

x = torch.randn(6, d_model)
logits, chosen = router(x).topk(top_k, dim=-1)
weights = logits.softmax(dim=-1)

out = torch.zeros_like(x)
for slot in range(top_k):
    for e in range(n_experts):
        rows = chosen[:, slot] == e
        if rows.any():
            out[rows] += weights[rows, slot, None] * experts[e](x[rows])
print(out.shape)
```

Like Mixtral, it takes the top-2 router logits and applies softmax over just those two. Production kernels group tokens by expert instead of looping.

### Trade-offs

| | Dense 13B | MoE, 47B total / 13B active |
| --- | --- | --- |
| FLOPs per token | about 13B-model level | about 13B-model level |
| Weight memory in fp16 | about 26 GB | about 93 GB |
| Quality | baseline | typically closer to a larger dense model |
| Serving | simple | expert parallelism, uneven expert load |
| Fine-tuning | standard | router instability, more memory |

### Training challenges

- **Load balancing:** an auxiliary loss (from the Switch Transformer line of work) or per-expert bias terms keep traffic even.
- **Capacity limits:** if too many tokens pick one expert, some are dropped or overflow, depending on the implementation.
- **Communication:** experts spread across GPUs need all-to-all traffic every MoE layer, which dominates at scale.

### Pitfalls in interviews

- "8x7B" doesn't mean 56B parameters; shared attention layers make it 46.7B.
- "Only 13B active" is about compute, not memory; you still pay to hold every expert.
- MoE helps throughput per FLOP, but at batch size 1 on one GPU a dense model of the same active size is easier to run.
