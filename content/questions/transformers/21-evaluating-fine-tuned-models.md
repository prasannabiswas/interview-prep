---
id: transformers-evaluating-fine-tuned-models
title: Your fine-tuned model is great on the training set but useless in production. What would you check?
followUps:
  - q: Why can't you compare perplexity across two different models?
    a: >-
      Perplexity is measured per token, and different tokenizers split the same text into different numbers of tokens,
      so the scores aren't on the same scale. It also measures next-token prediction on that dataset, not task quality.
      Compare on task metrics, or on bits per byte if you must compare language modelling.
  - q: How would you use an LLM as a judge without fooling yourself?
    a: >-
      Give it a clear rubric, prefer pairwise comparisons with randomised order to avoid position bias, use a different
      model from the one being tested where possible, and validate the judge against a small set of human labels before
      trusting it. Watch for its preference for longer answers.
  - q: Which train-serve mismatch do you see most often with chat models?
    a: >-
      Prompt formatting. Training data is built by concatenating strings by hand while production uses
      `apply_chat_template`, or the system prompt differs. The model sees token sequences it never trained on, so it
      ignores instructions or doesn't stop; use the same formatting function in both places.
difficulty: medium
tags: [testing, monitoring, fine-tuning]
order: 21
answer: >-
  First I'd check whether I ever measured generalisation: a held-out set that is deduplicated against the training data
  and split by time or customer, because great training metrics alone usually mean overfitting or leakage. Next I'd look
  for train-serve skew: a different chat template, system prompt, tokenizer, truncation length or decoding settings in
  production, or production inputs that look nothing like the training data. Then I'd fix the evaluation itself:
  perplexity or loss shows how well the model predicts text, not whether it does the task, so I'd use task metrics such
  as exact match, F1 or test pass rates, plus hallucination and groundedness checks and a small human review. Finally
  I'd log real inputs and outputs, turn failures into a regression set and monitor quality over time.
---

### A debugging checklist

| Area | What to check | Typical symptom |
| --- | --- | --- |
| Overfitting | training versus validation loss; number of epochs | validation loss rises while training loss falls |
| Leakage | duplicates and near-duplicates across splits; future data in training | evaluation scores that look too good |
| Distribution shift | length, language, typos and new categories in real traffic | fine on the test set, poor on live inputs |
| Train-serve skew | chat template, system prompt, special tokens, `max_length`, padding side, quantisation, decoding settings | ignores instructions, rambles, never stops |
| Label quality | annotator agreement, inconsistent guidelines | a ceiling the model can't break |
| Metric mismatch | optimising loss while users care about correctness | metrics improve, users don't notice |

### Choosing metrics

| Task | Metrics |
| --- | --- |
| Language modelling | perplexity (only with the same tokenizer and data) |
| Classification | accuracy, macro-F1, confusion matrix, calibration |
| Extraction and QA | exact match, token-level F1, JSON schema validity |
| Summarisation | ROUGE (weak on its own), rubric-based LLM judge, human review |
| Code | pass@k on unit tests |
| RAG answers | faithfulness to retrieved context, answer relevance, citation accuracy |

Perplexity is the exponent of the average negative log-likelihood per token:

```text title="Perplexity"
perplexity = exp( mean over tokens of −log P(token | previous tokens) )
```

A perplexity of 10 means the model is, on average, as uncertain as choosing among 10 equally likely tokens. Lower is better.

### Hallucination checks

- **Groundedness:** is every claim supported by the provided context? Check with an NLI model or a rubric-based judge.
- **Abstention:** include questions whose answers are *not* in the context; the right output is "I don't know".
- **Consistency:** sample several answers; disagreement signals low confidence.
- **References:** for factual QA, compare against known answers, not just fluency.

### Evaluate with the production prompt

```python title="Scoring a held-out set the way production calls the model"
import evaluate
from transformers import AutoModelForCausalLM, AutoTokenizer

model_id = "my-org/ticket-extractor"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id, dtype="auto", device_map="auto")
exact_match = evaluate.load("exact_match")


def predict(question):
    messages = [{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": question}]
    inputs = tokenizer.apply_chat_template(
        messages, add_generation_prompt=True, return_tensors="pt", return_dict=True
    ).to(model.device)
    output = model.generate(**inputs, max_new_tokens=64, do_sample=False)
    return tokenizer.decode(output[0, inputs["input_ids"].shape[1]:], skip_special_tokens=True).strip()


predictions = [predict(row["question"]) for row in test_rows]
references = [row["answer"] for row in test_rows]
print(exact_match.compute(predictions=predictions, references=references))
```

`SYSTEM_PROMPT` and the formatting should be imported from the same module the production service uses, so the evaluation can't drift from reality.

### Keep watching after launch

Log prompts and outputs (with PII handling), user feedback, refusal rate, output length and latency. Sample real traffic for review every week, add each confirmed failure to a regression set, and run that set against every new checkpoint before it ships.
