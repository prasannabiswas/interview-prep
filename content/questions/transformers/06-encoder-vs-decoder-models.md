---
id: transformers-encoder-vs-decoder-models
title: BERT, GPT or T5? How do you choose between encoder-only, decoder-only and encoder-decoder models for a task?
followUps:
  - q: Can a decoder-only model produce good embeddings?
    a: >-
      Yes, after the right training. Many top embedding models, such as Qwen3-Embedding, are decoder LLMs fine-tuned
      contrastively and pooled over the last token or the mean. A raw causal LM's hidden states make poor sentence
      embeddings without that training.
  - q: Why isn't BERT used to generate text?
    a: >-
      Masked language modelling teaches it to fill blanks using both sides of the context, not to produce text left to
      right. There is no causal factorisation to sample from, so generation is awkward and slow compared with a decoder.
  - q: Why is Whisper an encoder-decoder model?
    a: >-
      The input (an audio spectrogram) and the output (text) are different modalities with different lengths. The
      encoder reads the whole clip bidirectionally once, and the decoder generates the transcript token by token while
      attending to it through cross-attention.
difficulty: easy
tags: [architecture, llm]
order: 6
answer: >-
  Encoder-only models like BERT and RoBERTa see the whole input in both directions, so they produce strong
  representations for classification, named-entity recognition and embeddings, but they don't generate text.
  Decoder-only models like GPT, Llama and Mistral use causal attention and predict the next token, which makes them the
  default for generation, chat and in-context learning. Encoder-decoder models like T5 and BART encode the input
  bidirectionally and generate the output through cross-attention, which suits input-to-output tasks such as
  translation and summarisation. In practice I pick a small encoder for cheap, high-volume understanding tasks and a
  decoder-only LLM when the output is open-ended text or the task keeps changing.
---

### The three families

| Family | Attention | Pretraining | Examples | Best for | Hugging Face class |
| --- | --- | --- | --- | --- | --- |
| Encoder-only | bidirectional | masked LM | BERT, RoBERTa, DeBERTa, ModernBERT | classification, NER, extractive QA, embeddings | `AutoModelForSequenceClassification`, `AutoModelForTokenClassification` |
| Decoder-only | causal | next-token prediction | GPT, Llama, Mistral, Qwen | generation, chat, code, few-shot tasks | `AutoModelForCausalLM` |
| Encoder-decoder | bidirectional encoder, causal decoder with cross-attention | span corruption (T5), denoising (BART) | T5, FLAN-T5, BART, Whisper | translation, summarisation, speech-to-text | `AutoModelForSeq2SeqLM` |

### Why decoder-only won for LLMs

- **Every token is a training signal.** Next-token prediction learns from every position, while masked LM learns from about 15% of them.
- **One interface for every task.** Classification, extraction and summarisation can all be phrased as "continue this text", which enables prompting and in-context learning.
- **Simple to scale and serve.** One stack, one objective, and generation reuses the KV cache.

### When a small encoder is the right answer

Routing 2 million support tickets a day into 12 queues doesn't need a 7B chat model. A fine-tuned encoder of around 100M parameters runs in milliseconds on a CPU or small GPU, is easy to calibrate and costs a fraction as much. Reach for the LLM when labels are scarce, categories change often or the output must be free text.

### Same library, different heads

```python title="Loading each family with the Auto classes"
from transformers import AutoModelForCausalLM, AutoModelForSeq2SeqLM, AutoModelForSequenceClassification

classifier = AutoModelForSequenceClassification.from_pretrained("google-bert/bert-base-uncased", num_labels=3)
summariser = AutoModelForSeq2SeqLM.from_pretrained("google-t5/t5-small")
generator = AutoModelForCausalLM.from_pretrained("Qwen/Qwen2.5-0.5B-Instruct")
```

The classifier's head is newly initialised, so it needs fine-tuning before its predictions mean anything.
