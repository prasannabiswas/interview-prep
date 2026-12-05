---
id: transformers-causal-and-padding-masks
title: What do the causal mask and the padding mask each prevent, and how does getting them wrong show up in a batch?
followUps:
  - q: Why doesn't BERT need a causal mask?
    a: >-
      It is trained with masked language modelling, where the target tokens are replaced by `[MASK]` in the input.
      Seeing both sides is the point, and leakage is prevented by hiding the input tokens, not by restricting attention.
  - q: A classifier gives a different score for the same sentence depending on what else is in the batch. What's wrong?
    a: >-
      Almost always padding. Either `attention_mask` isn't passed to the model, or a custom pooling step averages over
      pad positions. Pass the mask through and multiply hidden states by it before mean pooling.
  - q: How does the causal mask let a decoder train on a whole sequence in one pass?
    a: >-
      Each position only sees earlier tokens, so the output at position `t` is a valid prediction of token `t + 1`.
      One forward pass yields a prediction for every position in parallel (teacher forcing), whereas generation has to
      run step by step.
difficulty: medium
tags: [deep-learning, llm]
order: 7
answer: >-
  The padding mask stops tokens from attending to the filler tokens added so every sequence in a batch has the same
  length; in Hugging Face it's the `attention_mask` the tokenizer returns, 1 for real tokens and 0 for padding. The
  causal mask stops each position from attending to later positions, so a decoder can't peek at the token it is being
  trained to predict. Both work by setting the masked scores to `-inf` before softmax, which gives those positions
  exactly zero weight. A missing padding mask makes outputs change with batch composition, and a missing causal mask
  gives a suspiciously low training loss and a model that can't generate.
---

### The padding mask

```text title="Two sequences padded to the same length"
sequence   tokens                         attention_mask
1          [CLS] i love tea [SEP]         1 1 1 1 1
2          [CLS] hi [SEP] [PAD] [PAD]     1 1 1 0 0
```

Without the mask, "hi" would attend to two meaningless `[PAD]` vectors and its representation would depend on how much padding the batch needed.

### The causal mask

```text title="Which keys each query may see"
             The   cat   sat   down
q: The        ✓     ✗     ✗     ✗
q: cat        ✓     ✓     ✗     ✗
q: sat        ✓     ✓     ✓     ✗
q: down       ✓     ✓     ✓     ✓
```

It is an upper-triangular matrix of `-inf` added to the scores. Decoders combine it with the padding mask; encoders use padding only; in an encoder-decoder, cross-attention uses the encoder's padding mask.

### Left padding for batched generation

A decoder continues from the **last** position of each row. With right padding, the last position of a short prompt is a pad token, so the model generates after padding and produces garbage. Pad on the left instead, and give the tokenizer a pad token if it has none.

```python title="Batched generation with left padding"
from transformers import AutoModelForCausalLM, AutoTokenizer

model_id = "Qwen/Qwen2.5-0.5B-Instruct"
tokenizer = AutoTokenizer.from_pretrained(model_id, padding_side="left")
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token
model = AutoModelForCausalLM.from_pretrained(model_id, dtype="auto", device_map="auto")

prompts = ["1, 2, 3,", "The capital of France is"]
inputs = tokenizer(prompts, padding=True, return_tensors="pt").to(model.device)
output_ids = model.generate(**inputs, max_new_tokens=10)
print(tokenizer.batch_decode(output_ids, skip_special_tokens=True))
```

`**inputs` passes both `input_ids` and `attention_mask`, so the pad positions are ignored.

### Pitfalls

- Calling `model.generate(inputs["input_ids"])` without the mask: Transformers warns, and results differ between batch size 1 and batch size 8.
- Labels for padding positions should be `-100` so the loss ignores them. The data collators do this, but hand-built datasets often don't.
- Mask conventions differ: a 2-D padding mask uses 1 = keep, while an additive float mask uses `0.0` = keep and `-inf` = mask. Passing 1/0 floats where the backend adds them to scores masks nothing.
