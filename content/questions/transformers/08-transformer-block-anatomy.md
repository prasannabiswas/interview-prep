---
id: transformers-block-anatomy
title: Inside one transformer block, what do the residual connections, layer norm and feed-forward network each contribute?
followUps:
  - q: Why do transformers use LayerNorm and not BatchNorm?
    a: >-
      BatchNorm statistics depend on the other examples in the batch, and on padding, which is unstable with variable
      sequence lengths and batch size 1 at inference. LayerNorm normalises each token's features on their own, so it
      behaves identically in training and inference.
  - q: Where do most of a transformer's parameters live?
    a: >-
      With an FFN inner size of `4·d_model`, each block has about `4·d²` attention weights and `8·d²` FFN weights, so
      roughly two thirds are in the FFN. The embedding matrix (`vocab × d_model`) adds a large share for small models
      with big vocabularies.
  - q: What do people mean by the "residual stream"?
    a: >-
      Viewing the residual path as a shared channel that runs through the whole network: every attention and FFN
      sub-layer reads from it and adds its output back, so information accumulates instead of being overwritten. It is
      the standard mental model in interpretability work.
difficulty: medium
tags: [deep-learning, architecture]
order: 8
answer: >-
  A block has two sub-layers: multi-head attention, which mixes information across tokens, and a position-wise
  feed-forward network, which transforms each token on its own and holds much of the model's learned knowledge. Each
  sub-layer sits inside a residual connection, `x + Sublayer(x)`, so gradients get a direct path through dozens of
  layers and each layer only learns a correction. Layer normalisation keeps activations in a stable range; the original
  paper normalised after the residual add (post-LN), but most modern LLMs normalise the input of each sub-layer
  (pre-LN), which trains more stably without delicate warm-up. Many current models also replace LayerNorm with RMSNorm
  and the ReLU FFN with a gated SwiGLU variant.
---

### Data flow

```text title="Post-LN versus pre-LN"
Post-LN (original transformer, BERT)       Pre-LN (GPT-2 onward, Llama, Mistral)
x = Norm(x + Attention(x))                 x = x + Attention(Norm(x))
x = Norm(x + FFN(x))                       x = x + FFN(Norm(x))
                                           final Norm after the last block
```

### The feed-forward network

`FFN(x) = W_2 · activation(W_1 · x + b_1) + b_2`, applied to each token independently. The inner size is usually `4 × d_model` (2,048 for `d_model = 512`). Attention decides *which* information to gather; the FFN decides *what to do with it*, and research suggests FFN layers behave like key-value memories that store many factual associations.

Llama-style models use SwiGLU: `W_2 · (SiLU(W_1·x) ⊙ (W_3·x))`, with a smaller inner size (about `2.7 × d_model`) so the parameter count stays similar.

### Residual connections

The identity path means a block can start out close to "do nothing" and learn small refinements, and the gradient always has a clean route back to early layers. That is what makes stacks of 32 to 100+ blocks trainable.

### LayerNorm, RMSNorm and where to put them

| | Post-LN | Pre-LN |
| --- | --- | --- |
| Position | after the residual add | before each sub-layer |
| Training | needs learning-rate warm-up; deep stacks can diverge | stable at depth |
| Used by | original transformer, BERT | GPT-2, GPT-3, Llama, Mistral |

LayerNorm subtracts the mean and divides by the standard deviation of each token's features, then applies a learned scale and bias. RMSNorm skips the mean subtraction and only divides by the root mean square, which is cheaper and works as well in practice.

### A minimal pre-LN block

```python title="A pre-LN decoder block in PyTorch"
import torch
from torch import nn


class Block(nn.Module):
    def __init__(self, d_model=512, n_heads=8, d_ff=2048):
        super().__init__()
        self.norm1 = nn.LayerNorm(d_model)
        self.attn = nn.MultiheadAttention(d_model, n_heads, batch_first=True)
        self.norm2 = nn.LayerNorm(d_model)
        self.ffn = nn.Sequential(nn.Linear(d_model, d_ff), nn.GELU(), nn.Linear(d_ff, d_model))

    def forward(self, x):
        seq_len = x.size(1)
        future = torch.triu(torch.ones(seq_len, seq_len, dtype=torch.bool, device=x.device), diagonal=1)
        h = self.norm1(x)
        x = x + self.attn(h, h, h, attn_mask=future, need_weights=False)[0]
        x = x + self.ffn(self.norm2(x))
        return x


print(Block()(torch.randn(2, 4, 512)).shape)
```

In `nn.MultiheadAttention`, a boolean `attn_mask` uses `True` for positions that may **not** be attended, which here are the future tokens.
