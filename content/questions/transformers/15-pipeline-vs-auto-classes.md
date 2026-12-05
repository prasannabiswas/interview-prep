---
id: transformers-pipeline-vs-auto-classes
title: In Hugging Face `transformers`, when would you use `pipeline`, and when would you drop down to `AutoTokenizer` and the `AutoModel…` classes?
followUps:
  - q: What happens if you load a base checkpoint with `AutoModelForSequenceClassification`?
    a: >-
      The body weights load, but the classification head is new and randomly initialised, and Transformers warns that
      some weights were newly initialised. Predictions are meaningless until you fine-tune; pass `num_labels` and the
      `id2label` mapping when loading.
  - q: Why pin a `revision` when loading from the Hub?
    a: >-
      Hub repositories are git repos and can change under the same name. Pinning a commit hash keeps weights, tokenizer
      and config reproducible and auditable, and it is also a supply-chain safeguard, especially with
      `trust_remote_code=True`.
  - q: What does `device_map="auto"` do?
    a: >-
      It uses Accelerate to place layers across the available GPUs first, then CPU and disk if needed, so a model larger
      than one GPU can still load. It is meant for inference, and offloaded layers are slow.
difficulty: easy
tags: [llm, architecture]
order: 15
answer: >-
  `pipeline` bundles tokenisation, the forward pass and post-processing behind one call, so it's the quickest way to
  prototype or run a standard task such as classification, NER, summarisation or text generation. I drop to
  `AutoTokenizer` plus a task class like `AutoModelForSequenceClassification` or `AutoModelForCausalLM` when I need
  control: custom batching and padding, access to logits or hidden states, a training loop, quantisation or attention
  settings, or integration into my own service. The Auto classes read the checkpoint's `config.json` and build the
  right architecture, so the same code works for BERT, Llama or Qwen. Either way I pin the model name and revision
  instead of relying on a task's default model.
---

### A prototype with `pipeline`

```python title="Classification and chat with pipeline"
from transformers import pipeline

classifier = pipeline("text-classification", model="distilbert/distilbert-base-uncased-finetuned-sst-2-english")
print(classifier(["The delivery was quick.", "The app keeps crashing."]))

chat = pipeline("text-generation", model="Qwen/Qwen2.5-0.5B-Instruct", dtype="auto", device_map="auto")
messages = [{"role": "user", "content": "Explain the KV cache in one sentence."}]
reply = chat(messages, max_new_tokens=60)
print(reply[0]["generated_text"][-1]["content"])
```

With chat-style input, the text-generation pipeline applies the model's chat template and returns the conversation with the new assistant message at the end.

### The same classification by hand

```python title="Classification with AutoTokenizer and AutoModelForSequenceClassification"
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

model_id = "distilbert/distilbert-base-uncased-finetuned-sst-2-english"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForSequenceClassification.from_pretrained(model_id)
model.eval()

texts = ["The delivery was quick.", "The app keeps crashing."]
batch = tokenizer(texts, padding=True, truncation=True, return_tensors="pt")
with torch.inference_mode():
    probs = model(**batch).logits.softmax(dim=-1)

labels = [model.config.id2label[i] for i in probs.argmax(dim=-1).tolist()]
print(list(zip(texts, labels, probs.max(dim=-1).values.tolist())))
```

### Which Auto class

| Class | Output | Typical use |
| --- | --- | --- |
| `AutoModel` | hidden states, no task head | features, custom heads |
| `AutoModelForSequenceClassification` | one label per input | sentiment, routing, moderation |
| `AutoModelForTokenClassification` | one label per token | NER, PII detection |
| `AutoModelForQuestionAnswering` | start and end of an answer span | extractive QA |
| `AutoModelForCausalLM` | next-token logits, `generate` | GPT, Llama, Qwen, Mistral |
| `AutoModelForSeq2SeqLM` | encoder-decoder generation | T5, BART, translation |

### Production notes

- Pass `revision="<commit hash>"` to `from_pretrained` for reproducible deployments.
- `trust_remote_code=True` runs Python from the model repository, so review it first.
- Use `dtype="auto"` to load weights in their saved precision; otherwise PyTorch loads float32 and doubles memory for bf16 checkpoints. Transformers v5 renamed `torch_dtype` to `dtype` and is PyTorch-only.
- `pipeline` without `model=` falls back to a default checkpoint for the task and warns; never ship that.
- For high-traffic LLM serving, use an inference engine such as vLLM or SGLang rather than a pipeline in a web handler.
