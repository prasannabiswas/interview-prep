---
id: transformers-why-replaced-rnns
title: Why did transformers replace RNNs and LSTMs for most language tasks, and is there anything RNNs still do better?
followUps:
  - q: If an RNN uses constant memory per step, why not use one for very long inputs?
    a: >-
      Its inference loop is cheap, but it squeezes the whole history into one fixed-size state and it still trains
      step by step. Newer state-space and linear-recurrence models such as Mamba and RWKV revisit the idea with parallel
      training, and some production models mix those layers with attention.
  - q: Did transformers remove sequential computation completely?
    a: >-
      Only for training and for reading the prompt. Generation is still sequential: a decoder produces one token,
      appends it and runs again. That is why decoding speed, batching and the KV cache matter so much in serving.
  - q: What was the original transformer built for?
    a: >-
      Machine translation. "Attention Is All You Need" (Vaswani et al., 2017) proposed an encoder-decoder that beat
      recurrent and convolutional models on WMT 2014 English-German and English-French, and the big model trained in
      3.5 days on eight GPUs, a fraction of the cost of earlier systems.
difficulty: easy
tags: [deep-learning, architecture]
order: 1
answer: >-
  RNNs read a sequence one token at a time, so training can't be parallelised across positions, and information from
  early tokens has to survive many updates of a hidden state, which makes long-range dependencies hard to learn. A
  transformer replaces recurrence with self-attention: every token looks at every other token in one step, so any two
  positions are directly connected and the whole sequence trains in parallel on GPUs. That parallelism made
  pretraining on huge corpora practical, and scale is what made transformers win. The trade-off is that attention cost
  grows quadratically with sequence length, while an RNN's cost per step stays constant.
---

### The problem with recurrence

An RNN updates a hidden state token by token: `h_t = f(h_(t-1), x_t)`. That design causes three problems.

- **No parallelism over time.** You can't compute step 50 before step 49, so long sequences leave a GPU mostly idle.
- **Long paths.** Information from token 1 reaches token 500 only after 499 updates. Gradients shrink or explode along that path. LSTM and GRU gates help but don't remove the problem.
- **A fixed-size bottleneck.** Early seq2seq models squeezed a whole source sentence into one vector. Attention was first added *on top of* RNNs (Bahdanau et al., 2014) to fix this. The transformer kept the attention and removed the recurrence.

### What self-attention changes

The original paper compares layer types like this (`n` = sequence length, `d` = model width, `k` = kernel size):

| Layer type | Compute per layer | Sequential steps | Longest path between two tokens |
| --- | --- | --- | --- |
| Self-attention | `O(n²·d)` | `O(1)` | `O(1)` |
| Recurrent | `O(n·d²)` | `O(n)` | `O(n)` |
| Convolutional | `O(k·n·d²)` | `O(1)` | `O(log_k(n))` |

A constant path length makes long-range dependencies easier to learn, and `O(1)` sequential steps make training parallel.

### Why it won in practice

- **Scale.** Parallel training made it affordable to pretrain on billions of tokens and then transfer to many tasks (BERT, GPT).
- **One architecture for everything.** The same block now handles text, images (ViT), speech (Whisper) and multimodal models.
- **Hardware fit.** Attention and feed-forward layers are large matrix multiplications, which GPUs and TPUs run very efficiently.

### Where the trade-off bites

- Attention compute grows with `n²`, so long contexts are expensive (FlashAttention, sliding windows and retrieval help).
- Generation is still one token at a time, and the KV cache grows with every token.
- For streaming signals with tight memory, such as on-device audio, recurrent or state-space models can still be the better fit.
