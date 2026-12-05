---
id: transformers-pretraining-objectives
title: How do masked and causal language modelling differ, and why did next-token prediction win for LLMs?
followUps:
  - q: Why does BERT replace only 80% of the chosen tokens with `[MASK]`?
    a: >-
      `[MASK]` never appears when the model is fine-tuned or used. Leaving 10% unchanged and swapping 10% for random
      tokens forces the model to build a good representation for every token, not just the masked ones, which reduces
      the mismatch between pretraining and fine-tuning.
  - q: Is a causal LM worse at understanding tasks than BERT?
    a: >-
      Per parameter, small encoders are often better at classification and embeddings because they see both sides of
      the text. At LLM scale, decoder-only models match or beat them on most benchmarks but cost far more to run, so a
      fine-tuned encoder is still the efficient choice for narrow, high-volume tasks.
  - q: What does teacher forcing mean here, and what problem does it create?
    a: >-
      During training the model is always fed the true previous tokens, so all positions are computed in one parallel
      pass. At inference it consumes its own outputs, so an early mistake can push it into text it never saw in
      training and errors compound (exposure bias).
difficulty: medium
tags: [llm, deep-learning]
order: 10
answer: >-
  Masked language modelling, used by BERT, hides about 15% of the input tokens and trains the model to recover them
  from context on both sides, which gives strong bidirectional representations for understanding tasks. Causal
  language modelling, used by GPT-style models, trains the model to predict each next token from only the tokens
  before it, so every position in every sequence is a training signal and the trained model can generate text
  directly. Next-token prediction won for LLMs because it scales cleanly, matches how the model is used at inference
  and lets one model handle any task phrased as text. T5's span corruption sits in between: spans are masked in the
  encoder input and the decoder generates them.
---

### Side by side

| | Masked LM (BERT) | Causal LM (GPT) | Span corruption (T5) |
| --- | --- | --- | --- |
| Input | text with about 15% of tokens selected for masking | text as is | spans replaced by sentinel tokens |
| Predicts | the selected tokens only | the next token at every position | the missing spans, in order |
| Context used | both sides | left only | encoder both sides, decoder left only |
| Natural use | classify, tag, embed | generate, chat, reason | text-to-text tasks |

### BERT's masking details

Of the 15% of tokens selected, 80% become `[MASK]`, 10% become a random token and 10% stay unchanged. The original BERT also trained next-sentence prediction; RoBERTa later dropped it, trained longer on more data with dynamic masking and did better.

### The causal LM loss

```text title="Inputs and targets are the same text shifted by one"
tokens:   The   cat   sat   on    the   mat
input:    The   cat   sat   on    the
target:   cat   sat   on    the   mat

loss = mean over positions of −log P(target_t | tokens before t)
```

In Hugging Face you pass `labels=input_ids` and the model shifts them internally. The exponent of the loss is the perplexity.

```python title="Causal LM loss and perplexity"
from transformers import AutoModelForCausalLM, AutoTokenizer

model_id = "openai-community/gpt2"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id)

batch = tokenizer("The cat sat on the mat.", return_tensors="pt")
outputs = model(**batch, labels=batch["input_ids"])
print(f"loss={outputs.loss.item():.2f} perplexity={outputs.loss.exp().item():.1f}")
```

For masked LM training, `DataCollatorForLanguageModeling(tokenizer, mlm=True)` does the 15% / 80-10-10 masking for you; `mlm=False` gives causal LM batches.

### Why next-token prediction won

- **Denser signal:** every token is a target, against about 15% for masked LM.
- **No train/inference gap in the task:** the model is trained to do exactly what it does when generating.
- **In-context learning:** at scale, causal LMs learn to follow examples in the prompt (GPT-3), so one model covers many tasks without fine-tuning.

### Pretraining is only step one

A base model trained this way continues text; it doesn't reliably follow instructions. Supervised fine-tuning and preference tuning (RLHF or DPO) turn it into an assistant.
