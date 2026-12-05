---
id: transformers-instruction-tuning-rlhf-dpo
title: A base model completes text but ignores instructions. Walk me through how SFT, RLHF and DPO turn it into an assistant.
followUps:
  - q: What is reward hacking?
    a: >-
      The policy finds outputs the reward model scores highly but people don't actually prefer, such as longer, more
      confident or more flattering answers. The KL penalty to the reference model, better reward data and periodically
      refreshing the reward model keep it in check.
  - q: What does `β` control in DPO?
    a: >-
      How strongly the policy is held near the reference model. A higher `β` keeps it closer; a lower `β` lets the
      preference data pull it further, which can overfit the pairs and hurt fluency.
  - q: When would you still choose reinforcement learning over DPO?
    a: >-
      When a reward can be computed automatically, such as tests passing or a maths answer being verifiably correct,
      and you want the model to explore and improve on its own samples. Reasoning models are trained this way, for
      example with GRPO. DPO can only learn from the fixed pairs you collected.
difficulty: hard
tags: [fine-tuning, llm, senior]
order: 11
answer: >-
  First, supervised fine-tuning (SFT, often called instruction tuning) trains the base model on curated prompt and
  response pairs in a chat format, which teaches it to answer instead of merely continuing text. Then preference tuning
  aligns it with what people prefer. Classic RLHF trains a reward model on human comparisons of two responses and
  optimises the policy against it with PPO, adding a KL penalty so it doesn't drift too far from the SFT model. DPO
  skips the separate reward model and the RL loop: it uses the same preference pairs directly in a classification-style
  loss that raises the likelihood of the chosen answer relative to the rejected one, measured against a frozen
  reference model. DPO is simpler and more stable to run, while RL stays useful when you have a reward you can compute.
---

### The pipeline

```text title="From raw text to assistant"
pretraining on trillions of tokens (next-token)             →  base model
SFT on (instruction, response) pairs                        →  follows instructions
preference tuning on (prompt, chosen, rejected) triples     →  helpful, harmless, on-style
```

### Supervised fine-tuning

- Quality beats quantity: the LIMA paper got a strong assistant from 1,000 carefully curated examples.
- The loss is usually computed only on the response tokens; prompt tokens get the label `-100`.
- Data is formatted with the model's chat template (`tokenizer.apply_chat_template`), and inference must use the same template.

### RLHF versus DPO

| | RLHF with PPO | DPO |
| --- | --- | --- |
| Data | human preference pairs, plus prompts for sampling | preference pairs |
| Models in memory | policy, reference, reward model, value model | policy and reference |
| Training | sample from the policy, score with the reward model, PPO update | supervised loss on fixed pairs, offline |
| Effort | many hyperparameters, expensive, can be unstable | simple, cheap, stable |
| Main risk | reward hacking | overfitting the pairs; no exploration beyond the data |

The DPO loss for one pair, with chosen answer `y_w`, rejected answer `y_l` and prompt `x`:

```text title="DPO loss"
loss = −log σ( β · [ (log π(y_w|x) − log π_ref(y_w|x)) − (log π(y_l|x) − log π_ref(y_l|x)) ] )
```

It pushes the policy `π` to prefer `y_w` over `y_l` by more than the reference model `π_ref` does.

### A preference row

```python title="The shape DPO trainers expect"
row = {
    "prompt": "Summarise this refund policy in one sentence.",
    "chosen": "You can get a full refund within 30 days if you keep the receipt.",
    "rejected": "Our company values customers and has many policies about money.",
}
```

In the Hugging Face ecosystem the TRL library provides `SFTTrainer`, `DPOTrainer` and `GRPOTrainer`, and all of them work with PEFT adapters.

### Where reinforcement learning is back

Reasoning models are trained with RL on verifiable rewards such as unit tests and checked maths answers. GRPO, used for DeepSeek-R1, drops the value model and scores each answer relative to a group of answers sampled for the same prompt.

### Pitfalls

- Training and serving with different chat templates is the most common cause of a fine-tuned model "forgetting" how to stop.
- Reward models tend to prefer longer answers, so preference-tuned models drift towards verbosity unless you control for it.
- Further fine-tuning an aligned model on narrow data can weaken its safety behaviour; rerun safety evaluations after every round.
