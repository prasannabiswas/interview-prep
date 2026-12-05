---
id: transformers-positional-encoding
title: Self-attention ignores word order. How do transformers get position information, and why have most LLMs moved to RoPE?
followUps:
  - q: Why is relative position usually more useful than absolute position?
    a: >-
      Language patterns depend mostly on distance ("the word two back is an adjective"), not on being at index 731.
      Relative schemes let the same learned pattern apply anywhere in the sequence, which generalises better across
      positions and lengths.
  - q: A model trained with a 4K context falls apart at 16K. What can you do?
    a: >-
      Apply RoPE scaling (linear position interpolation, NTK-aware scaling or YaRN) so the new positions map into
      angles the model has seen, then ideally fine-tune briefly on long sequences. Also check KV-cache memory, and
      whether a variant already trained for long context exists, which is usually the cheaper option.
  - q: Why does ALiBi extrapolate well to longer inputs?
    a: >-
      The bias is a simple linear penalty on distance, so there is no position embedding to run out of range; longer
      inputs just mean larger penalties on far tokens. The paper is literally titled "Train Short, Test Long". The
      cost is a built-in recency bias that can underweight distant context.
difficulty: hard
tags: [deep-learning, architecture, senior]
order: 5
answer: >-
  Attention treats its input as a set, so position has to be injected. The original transformer added fixed sinusoidal
  vectors to the embeddings, BERT and GPT-2 learned one position vector per index, and most current LLMs such as
  Llama, Mistral and Qwen use RoPE, which rotates each query and key by an angle proportional to its position so their
  dot product depends only on the distance between them. RoPE adds no parameters, puts relative position directly into
  attention and can be stretched to longer contexts with scaling methods. ALiBi takes another route and subtracts a
  penalty proportional to distance from the attention scores.
---

### Why position must be added

Without it, attention is permutation-equivariant: "dog bites man" and "man bites dog" contain the same tokens, so they get the same set of outputs in a different order. Something has to tell the model where each token sits.

### The main options

| Method | How it works | Where position enters | Beyond training length | Examples |
| --- | --- | --- | --- | --- |
| Sinusoidal | fixed sin/cos waves of different frequencies added to embeddings | input | weak in practice | original transformer |
| Learned absolute | one trainable vector per index | input | impossible, no vector exists | BERT (512), GPT-2 (1,024) |
| RoPE | rotate pairs of query/key dimensions by `position × θ_i` | inside attention | limited, extendable with scaling | Llama, Mistral, Qwen, GPT-NeoX |
| ALiBi | add `−m × distance` to scores, slope `m` per head | attention scores | designed to extrapolate | BLOOM, MPT |

The sinusoidal formula from the paper:

```text title="Sinusoidal positional encoding"
PE(pos, 2i)   = sin(pos / 10000^(2i / d_model))
PE(pos, 2i+1) = cos(pos / 10000^(2i / d_model))
```

The authors also tried learned positions and got nearly identical results. They kept sinusoids hoping they would extrapolate to longer sequences.

### RoPE intuition

Treat each pair of dimensions in a query or key as a 2-D point and rotate it by an angle that grows with position. Each pair uses a different frequency `θ_i`, so some pairs track nearby order and others track long distances. Rotations compose, so the score depends only on the gap between positions:

```text title="Why RoPE is relative"
q at position m  →  R(m)·q          k at position n  →  R(n)·k

(R(m)·q)ᵀ · (R(n)·k) = qᵀ · R(m)ᵀ·R(n) · k = qᵀ · R(n − m) · k
```

Values are not rotated, only queries and keys, and there are no extra parameters.

### Extending context

A model trained at 4K positions has never seen the rotation angles for position 20,000, so quality collapses past the trained length. Position interpolation squeezes new positions into the trained range, while NTK-aware scaling and YaRN rescale frequencies more cleverly. Hugging Face exposes these as RoPE scaling settings in a model's config, and long-context releases usually combine them with a short fine-tune on long documents.

### Pitfalls

- A learned-position model like BERT hard-caps input length (512 tokens), so long documents must be chunked.
- An advertised 128K context doesn't mean the model uses all of it well; information in the middle of long prompts is often missed ("lost in the middle").
- Mixing scaling settings between training and serving silently degrades quality.
