---
id: transformers-self-attention-walkthrough
title: Walk me through one forward pass of self-attention for a 4-token sentence, with the tensor shapes at each step.
followUps:
  - q: Why use separate Q, K and V projections instead of comparing the raw embeddings?
    a: >-
      Separate projections let a token look for one thing (its query), advertise another (its key) and pass on a third
      (its value). Comparing raw embeddings would make every score symmetric and tie what a token looks for to what it
      contains, which is far less expressive.
  - q: What changes in cross-attention?
    a: >-
      Queries come from the decoder while keys and values come from the encoder output. With a target of length `m`
      and a source of length `n`, the score matrix is `m × n`, so each generated token can read the whole input. T5,
      BART and Whisper use it.
  - q: Does self-attention care about word order on its own?
    a: >-
      No. Without position information it is permutation-equivariant: shuffle the input tokens and the outputs are
      shuffled the same way, so "dog bites man" and "man bites dog" look alike. That is why positional encodings or
      RoPE are added.
difficulty: medium
tags: [deep-learning, algorithms]
order: 2
answer: >-
  Each token's embedding is multiplied by three learned matrices to get a query, a key and a value. I score every
  query against every key with a dot product, which gives a 4 × 4 matrix, divide by `√d_k`, apply a mask if there is
  one, and softmax each row so it sums to 1. Each token's output is the weighted average of all the value vectors using
  its row of weights, so "it" can pull in information from "cat". The formula is
  `Attention(Q, K, V) = softmax(Q·Kᵀ / √d_k) · V`, and the output has the same length as the input, so blocks stack.
---

### The intuition

Each token asks a question (query), every token offers a label (key) and some content (value). A token's output is a blend of everyone's content, weighted by how well their labels match its question.

### Shapes for one head

Sentence: "The cat sat down", `d_model = 512`, one head with `d_k = 64`.

```text title="One attention head, batch size 1"
X                      (4, 512)   token embeddings + position information
W_Q, W_K, W_V          (512, 64)  learned projections
Q = X·W_Q              (4, 64)
K = X·W_K              (4, 64)
V = X·W_V              (4, 64)
S = Q·Kᵀ               (4, 4)     row i = how well token i's query matches each key
S / √64                (4, 4)     scale by 1/8
A = softmax(S) by row  (4, 4)     each row sums to 1
Out = A·V              (4, 64)    each row is a weighted mix of value vectors
```

### One row worked through

Take the row for "sat" after scaling: scores against `[The, cat, sat, down]` are `[0.2, 2.1, 1.0, 0.3]`.

```text title="Softmax of one row"
exp:      1.22   8.17   2.72   1.35     sum = 13.46
weights:  0.09   0.61   0.20   0.10
output("sat") = 0.09·v_The + 0.61·v_cat + 0.20·v_sat + 0.10·v_down
```

"sat" now carries a lot of information about its subject, "cat".

### The same thing in code

```python title="Single-head self-attention in PyTorch"
import math

import torch

torch.manual_seed(0)
seq_len, d_model, d_k = 4, 512, 64
x = torch.randn(seq_len, d_model)

w_q = torch.randn(d_model, d_k) / math.sqrt(d_model)
w_k = torch.randn(d_model, d_k) / math.sqrt(d_model)
w_v = torch.randn(d_model, d_k) / math.sqrt(d_model)

q, k, v = x @ w_q, x @ w_k, x @ w_v
scores = q @ k.T / math.sqrt(d_k)
weights = torch.softmax(scores, dim=-1)
out = weights @ v

print(weights.shape, out.shape)
```

In real code you call `torch.nn.functional.scaled_dot_product_attention`, which does the same maths with fused, memory-efficient kernels.

### Pitfalls interviewers listen for

- Softmax runs along each **row** (over keys, `dim=-1`), not down the columns.
- The attention matrix isn't symmetric, because Q and K come from different projections.
- Attention itself only mixes values linearly; the non-linearity comes from the softmax and the feed-forward layer that follows.
- A real layer runs several heads in parallel and then applies an output projection `W_O`.
