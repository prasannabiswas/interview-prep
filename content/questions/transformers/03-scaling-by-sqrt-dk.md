---
id: transformers-scaling-by-sqrt-dk
title: Why do we divide by `√d_k` in attention, and what would go wrong if we didn't?
followUps:
  - q: Why divide by `√d_k` and not by `d_k`?
    a: >-
      Dividing by `d_k` would shrink the standard deviation to `1/√d_k`, so all scores would be nearly equal and the
      softmax nearly uniform at the start of training. `√d_k` is exactly the factor that brings the standard deviation
      back to about 1.
  - q: Can you drop the scaling at inference time if the model was trained with it?
    a: >-
      No. The scale is part of the function the weights were trained for, so removing it changes every attention score
      and the model's outputs. Decoding temperature is a separate knob applied to the final output logits, not to
      attention.
  - q: Is the variance argument still exact after training?
    a: >-
      No. It assumes independent, unit-variance query and key components, which holds roughly at initialisation. After
      training the vectors are correlated and scaled differently. The factor mainly keeps early training stable, and
      the model learns the score magnitudes it needs.
difficulty: medium
tags: [deep-learning, algorithms]
order: 3
answer: >-
  If the components of a query and a key are roughly independent with mean 0 and variance 1, their dot product has
  variance `d_k`, so with `d_k = 64` raw scores typically spread around ±8, and wider heads spread further. Softmax over
  scores that large saturates: one position takes almost all the weight and the gradients for the others become tiny,
  so training slows or stalls. Dividing by `√d_k` brings the variance back to about 1, which keeps softmax in a range
  where it still spreads attention and passes useful gradients. It is a fixed scale, not a learned parameter.
---

### The variance argument

A score is a sum of `d_k` products:

```text title="Why scores grow with d_k"
q·k = q_1·k_1 + q_2·k_2 + … + q_dk·k_dk

each term:  mean 0, variance 1   (q_i, k_i independent, mean 0, variance 1)
sum:        mean 0, variance d_k, standard deviation √d_k
scaled:     (q·k) / √d_k  →  variance 1
```

The original paper notes that without scaling, additive attention beat dot-product attention for larger `d_k`, and suspected large dot products were pushing softmax into regions with extremely small gradients.

### What saturation looks like

Same four keys, unscaled scores (typical spread for `d_k = 64`) versus scaled:

| Scores | Softmax weights |
| --- | --- |
| `[8, 4, 0, -4]` unscaled | `[0.982, 0.018, 0.0003, 0.00001]` (almost one-hot) |
| `[1, 0.5, 0, -0.5]` scaled by 1/8 | `[0.455, 0.276, 0.167, 0.102]` |

The softmax gradient is `∂p_i/∂z_j = p_i·(δ_ij − p_j)`. When `p` is nearly one-hot, every term is close to 0, so almost no learning signal flows back into Q and K.

### See it yourself

```python title="Score spread with and without scaling"
import torch

for d_k in (16, 64, 256):
    q = torch.randn(10_000, d_k)
    k = torch.randn(10_000, d_k)
    raw = (q * k).sum(dim=-1)
    scaled = raw / d_k ** 0.5
    print(d_k, round(raw.std().item(), 1), round(scaled.std().item(), 2))
```

The raw standard deviation comes out near 4, 8 and 16, while the scaled one stays near 1.

### Details worth knowing

- It is `d_k`, the **per-head** dimension (64 in the base transformer), not `d_model`.
- PyTorch's `scaled_dot_product_attention` applies `1/√E` by default (`E` = head dimension) and takes an optional `scale` argument.
- Some recent models also normalise queries and keys (QK-norm) to keep scores bounded when training at very large scale.
