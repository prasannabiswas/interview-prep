---
id: transformers-decoding-strategies
title: Greedy, beam search, temperature, top-k, top-p. How would you configure decoding for a support bot versus a story generator?
followUps:
  - q: Why does beam search often give worse chat replies than sampling?
    a: >-
      It maximises the likelihood of the whole sequence, which favours short, generic and repetitive text; good human
      writing is rarely the single most probable sequence. It works better for tasks with one right answer tightly
      tied to the input, such as translation or transcription.
  - q: Top-k or top-p, which would you pick?
    a: >-
      Top-p, usually. It adapts to the distribution: when the model is confident only a few tokens pass, and when it is
      unsure many do. A fixed `k` keeps too many candidates for peaked distributions and too few for flat ones, so a
      loose top-k is best used as a safety cap alongside top-p.
  - q: Is greedy decoding fully reproducible?
    a: >-
      Not always. Floating-point non-associativity on GPUs, different batch compositions and different kernels can flip
      a near-tie, after which the outputs diverge. For tests, fix the seed, batch size and hardware, or compare outputs
      semantically rather than character by character.
difficulty: medium
tags: [llm, prompting]
order: 14
answer: >-
  The model outputs a probability distribution for the next token, and the decoding strategy decides how to pick from
  it. Greedy takes the most likely token every time and beam search keeps the few best partial sequences; both are
  deterministic and suit input-grounded tasks like extraction or translation, but drift into dull, repetitive text on
  long outputs. Sampling draws from the distribution: temperature sharpens it (below 1) or flattens it (above 1), top-k
  keeps only the k most likely tokens, and top-p keeps the smallest set whose probabilities add up to p. For a support
  bot I'd use greedy or a low temperature for consistent, factual answers; for stories, a temperature around 0.8–1.0
  with top-p around 0.9, plus a repetition penalty if it loops.
---

### The pipeline for one step

```text title="From logits to the next token"
logits → divide by temperature → softmax → top-k / top-p filter → renormalise → pick (argmax or sample)
```

### A worked example

Next-token probabilities after "You will receive a …":

| Token | Probability | Top-k = 2 | Top-p = 0.9 |
| --- | --- | --- | --- |
| refund | 0.50 | 0.67 | 0.56 |
| return | 0.25 | 0.33 | 0.28 |
| exchange | 0.15 | removed | 0.17 |
| voucher | 0.07 | removed | removed |
| banana | 0.03 | removed | removed |

Greedy always says "refund". Top-p keeps "refund", "return" and "exchange" because together they first reach 0.90. A lower temperature would push "refund" towards 1.0 before filtering; a higher one would give "banana" a real chance.

### Strategies compared

| Strategy | In `generate` | Deterministic | Good for | Watch out for |
| --- | --- | --- | --- | --- |
| Greedy | `do_sample=False` (default) | yes | extraction, classification, short factual answers | repetition on long text |
| Beam search | `num_beams=4` | yes | translation, summarisation, speech | bland output, slower |
| Temperature sampling | `do_sample=True, temperature=0.7` | no | chat, creative writing | incoherence when too high |
| Top-k | `top_k=50` | no | cutting the long tail | ignores how peaked the distribution is |
| Top-p (nucleus) | `top_p=0.9` | no | adaptive tail cut | still needs a sensible temperature |

`min_p` is a newer alternative that keeps tokens whose probability is at least a fraction of the top token's.

### Two settings for one model

```python title="Support-bot and story settings"
from transformers import AutoModelForCausalLM, AutoTokenizer

model_id = "Qwen/Qwen2.5-0.5B-Instruct"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id, dtype="auto", device_map="auto")

support = dict(max_new_tokens=200, do_sample=False, repetition_penalty=1.1)
story = dict(max_new_tokens=600, do_sample=True, temperature=0.9, top_p=0.9)

messages = [{"role": "user", "content": "Write a two-line story about a lighthouse."}]
inputs = tokenizer.apply_chat_template(
    messages, add_generation_prompt=True, return_tensors="pt", return_dict=True
).to(model.device)
output = model.generate(**inputs, **story)
print(tokenizer.decode(output[0, inputs["input_ids"].shape[1]:], skip_special_tokens=True))
```

### Pitfalls

- Always set `max_new_tokens`; without it `generate` stops after a small default (20 tokens unless the model's generation config says otherwise).
- In Transformers, greedy means `do_sample=False`; don't ask for it with a sampling temperature of 0.
- Low temperature makes answers consistent, not correct: a hallucination at temperature 0 is just a reproducible hallucination.
- For JSON or other strict formats, prefer constrained decoding (a grammar or schema) over hoping a low temperature keeps the format.
