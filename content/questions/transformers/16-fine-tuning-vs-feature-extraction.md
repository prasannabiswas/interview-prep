---
id: transformers-fine-tuning-vs-feature-extraction
title: You have 5,000 labelled support tickets. Would you fine-tune a model with `Trainer` or train a classifier on frozen embeddings?
followUps:
  - q: Your fine-tuned classifier hits 99% on validation after one epoch. What do you suspect?
    a: >-
      Leakage. Look for duplicate or near-duplicate tickets across splits, a label leaking through the text (such as an
      auto-added "[Billing]" prefix), or a split that is trivially easy. Deduplicate, split by time or customer, and
      read the model's most confident predictions.
  - q: What learning rate would you use to fine-tune a BERT-sized model, and why so small?
    a: >-
      Typically 1e-5 to 5e-5 with warm-up for a few epochs. The pretrained weights are already good, and large steps
      overwrite that knowledge or diverge. LoRA adapters tolerate higher rates, around 1e-4 to 1e-3, because they are
      small and start from zero.
  - q: When would you prompt an LLM instead of training either?
    a: >-
      At cold start with no labels, or when categories change every week. Use zero- or few-shot prompting to get going
      and to bootstrap labels, then distil into a small fine-tuned classifier once volume and cost matter.
difficulty: medium
tags: [fine-tuning, deep-learning]
order: 16
answer: >-
  With 5,000 labels I'd start with the cheap baseline: freeze a pretrained encoder or embedding model, turn each ticket
  into a vector and train logistic regression on top, which takes minutes and shows how separable the classes are.
  Then I'd fully fine-tune a small encoder such as DeBERTa or RoBERTa with `AutoModelForSequenceClassification` and
  `Trainer`, which updates all the weights for the task and usually adds several points, especially when categories
  hinge on domain wording. Feature extraction wins when data is tiny, compute is limited or one embedding must serve
  many tasks; full fine-tuning wins when you have a few thousand good labels and accuracy matters. Either way I'd
  compare on a held-out, time-split test set with macro-F1, because ticket classes are usually imbalanced.
---

### The options

| | Frozen features + classifier | Full fine-tuning | LoRA / PEFT |
| --- | --- | --- | --- |
| What trains | a small head only | every weight | small adapter matrices |
| Data | tens to hundreds per class | about a thousand examples or more | similar to full fine-tuning |
| Compute | CPU is fine | a GPU for minutes to hours | a GPU, less memory |
| Accuracy | solid baseline | usually best | close to full |
| Reuse | one embedding, many heads | one model per task | one base, many adapters |

### The baseline: frozen embeddings

```python title="Frozen embeddings plus logistic regression"
from sentence_transformers import SentenceTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report

encoder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
X_train = encoder.encode(train_texts, batch_size=64)
X_test = encoder.encode(test_texts, batch_size=64)

clf = LogisticRegression(max_iter=1000, class_weight="balanced").fit(X_train, train_labels)
print(classification_report(test_labels, clf.predict(X_test)))
```

### Full fine-tuning with `Trainer`

The CSV files need a `text` column and an integer `label` column.

```python title="Fine-tuning a ticket classifier with Trainer"
import evaluate
import numpy as np
from datasets import load_dataset
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    DataCollatorWithPadding,
    Trainer,
    TrainingArguments,
)

labels = ["billing", "bug", "account", "feature_request"]
model_id = "microsoft/deberta-v3-base"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForSequenceClassification.from_pretrained(
    model_id,
    num_labels=len(labels),
    id2label=dict(enumerate(labels)),
    label2id={name: i for i, name in enumerate(labels)},
)

data = load_dataset("csv", data_files={"train": "train.csv", "validation": "validation.csv"})
data = data.map(lambda batch: tokenizer(batch["text"], truncation=True, max_length=256), batched=True)

f1 = evaluate.load("f1")


def compute_metrics(eval_pred):
    logits, label_ids = eval_pred
    return f1.compute(predictions=np.argmax(logits, axis=-1), references=label_ids, average="macro")


args = TrainingArguments(
    output_dir="ticket-classifier",
    learning_rate=2e-5,
    per_device_train_batch_size=16,
    num_train_epochs=3,
    weight_decay=0.01,
    eval_strategy="epoch",
    save_strategy="epoch",
    load_best_model_at_end=True,
    metric_for_best_model="f1",
)

trainer = Trainer(
    model=model,
    args=args,
    train_dataset=data["train"],
    eval_dataset=data["validation"],
    processing_class=tokenizer,
    data_collator=DataCollatorWithPadding(tokenizer),
    compute_metrics=compute_metrics,
)
trainer.train()
```

`DataCollatorWithPadding` pads each batch to its own longest sequence, which is faster than padding everything to 256. Keep a separate test set that you only touch once at the end.

### Pitfalls

- A learning rate like `1e-3` wrecks pretrained features in full fine-tuning; stay around `1e-5` to `5e-5`.
- Long tickets get truncated; check how many exceed `max_length`, and keep the start and end if the signal is there.
- Random splits leak near-duplicate tickets; split by time or customer.
- Accuracy hides weak minority classes; report macro-F1 and a confusion matrix.
- For very little data (a few dozen per class), SetFit, which contrastively fine-tunes a sentence-transformer, is a strong middle ground.
