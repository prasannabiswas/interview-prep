---
id: transformers-multi-head-attention
title: What does multi-head attention give you that one big attention head can't, and does it cost more compute?
followUps:
  - q: Why do most modern LLMs use grouped-query attention?
    a: >-
      Decoding is limited by reading the KV cache from memory. Letting several query heads share one key/value head
      shrinks the cache by the group factor (4× for 32 query heads and 8 KV heads) with little quality loss, which
      allows longer contexts and larger batches on the same GPU.
  - q: Can you remove attention heads after training?
    a: >-
      Often, yes. Studies such as "Are Sixteen Heads Really Better than One?" found many heads can be pruned at test
      time with a small accuracy drop, but which heads matter depends on the task, so measure before and after.
  - q: Do more heads always help?
    a: >-
      No. With a fixed `d_model`, more heads means a smaller `head_dim`, and very small heads can't represent rich
      matches. Most models keep `head_dim` around 64 to 128 and scale the number of heads with model width.
difficulty: medium
tags: [deep-learning, architecture]
order: 4
answer: >-
  Multi-head attention runs several attention operations in parallel, each with its own smaller Q, K and V
  projections, so different heads can track different relationships at once: one follows the previous token, another
  links a pronoun to its noun, another follows syntax. A single head produces one weighted average per token, which
  blurs those signals together. The heads' outputs are concatenated and mixed by an output projection `W_O`. Because
  each head works in `d_model / h` dimensions, the total parameters and FLOPs are about the same as one full-width
  head.
---

### The mechanics

```text title="Base transformer: d_model = 512, h = 8"
d_k = d_v = 512 / 8 = 64

head_i = Attention(X·W_Q_i, X·W_K_i, X·W_V_i)      (n, 64)   for i = 1…8
concat(head_1, …, head_8)                           (n, 512)
MultiHead(X) = concat(…) · W_O                      (n, 512)
```

In code it isn't a loop over heads. You project once to full width and reshape, so all heads run as one batched matrix multiplication.

```python title="Splitting into heads is a reshape"
import torch
from torch import nn

batch, seq_len, d_model, n_heads = 2, 4, 512, 8
head_dim = d_model // n_heads

x = torch.randn(batch, seq_len, d_model)
qkv_proj = nn.Linear(d_model, 3 * d_model)
out_proj = nn.Linear(d_model, d_model)


def split_heads(t):
    return t.view(batch, seq_len, n_heads, head_dim).transpose(1, 2)


q, k, v = (split_heads(t) for t in qkv_proj(x).chunk(3, dim=-1))
attn = nn.functional.scaled_dot_product_attention(q, k, v, is_causal=True)
out = out_proj(attn.transpose(1, 2).reshape(batch, seq_len, d_model))
print(out.shape)
```

### What it costs

- **Parameters:** `W_Q`, `W_K`, `W_V` and `W_O` are each `d_model × d_model` whatever `h` is, so about `4·d_model²` per layer.
- **FLOPs:** the score matrices cost `h × n² × d_k = n² × d_model`, the same as one head of full width.
- **Memory:** a naive implementation stores `h` attention matrices of size `n × n`. Fused kernels like FlashAttention avoid materialising them.

### Variants built for inference

| Variant | Key/value heads | KV cache size | Examples |
| --- | --- | --- | --- |
| Multi-head (MHA) | one per query head | largest | BERT, GPT-2, Llama 2 7B |
| Grouped-query (GQA) | groups of query heads share one, e.g. 8 for 32 | 4× smaller in that example | Llama 2 70B, Llama 3, Mistral 7B |
| Multi-query (MQA) | one shared by all heads | smallest | PaLM, Falcon-7B |

### Pitfalls

- `d_model` must divide evenly by the number of heads.
- Heads are not guaranteed to be interpretable; attention maps that look meaningful are a hint, not an explanation.
- GQA cuts KV memory, not the weight size of the query projections or the FFN.
