---
id: transformers-fine-tune-vs-prompt-vs-rag
title: When would you fine-tune with LoRA instead of just improving the prompt or adding RAG?
followUps:
  - q: How much data do you need for a useful LoRA fine-tune?
    a: >-
      For format and style, a few hundred to a few thousand high-quality examples often suffice; coverage and
      consistency matter more than volume. New domain skills need more. Always hold out an evaluation set and compare
      against the best prompted baseline, not against nothing.
  - q: Can fine-tuning reduce hallucinations in a RAG system?
    a: >-
      Yes, if you train on examples that answer only from the given context and say "I don't know" when the context
      lacks the answer; that teaches grounding behaviour. It doesn't fix bad retrieval, so measure retrieval recall
      separately.
  - q: What is the risk of fine-tuning an aligned chat model on your own data?
    a: >-
      It can erode safety behaviour and general skills, even with harmless-looking data. Mix in some general
      instruction data, keep the change small (modest rank, few epochs), and rerun safety and regression evaluations
      before release.
difficulty: medium
tags: [fine-tuning, rag, prompting, senior]
order: 18
answer: >-
  I go in order of cost: prompt engineering first, RAG when the model lacks facts, and fine-tuning when the problem is
  behaviour rather than knowledge. RAG is the right tool for knowledge that is private, large or changing, such as
  policies or product data, because you update an index instead of retraining and you can cite sources. LoRA
  fine-tuning is right when you need a consistent format, tone or domain skill that prompts can't reliably produce,
  when long few-shot prompts make every call slow and expensive, or when you want a small model to match a large one on
  a narrow task. They combine well: a model fine-tuned to use retrieved context faithfully is often the best production
  setup.
---

### Match the fix to the symptom

| Symptom | First fix | Why |
| --- | --- | --- |
| The model doesn't know our refund policy | RAG | private knowledge that changes |
| Answers are right but the format and tone drift | better prompt, then LoRA | behaviour, not facts |
| Every call carries a 3,000-token few-shot prompt | LoRA | bake the examples into weights and cut tokens |
| Answers must cite sources for audit | RAG | provenance comes from retrieval |
| Data changes daily | RAG | no retraining cycle |
| A 1B model must do one task on-device | fine-tune or distil | small models need training to be reliable |
| Different users may see different documents | RAG with access control | weights can't enforce permissions |
| Domain jargon is misread (ICD codes, legal clauses) | LoRA, sometimes continued pretraining | the model needs new patterns |

### Why not fine-tune the facts in

- New facts are learned slowly and unreliably from fine-tuning, and research has found that training on genuinely new knowledge can increase confident hallucination.
- Every update means another training run, evaluation and deployment.
- There is no citation trail, and you can't remove one customer's data from weights on request.

### Cost at a glance

| | Prompting | RAG | LoRA fine-tune |
| --- | --- | --- | --- |
| Upfront work | hours | days: ingest, chunk, embed, evaluate retrieval | days to weeks: data, training, evaluation |
| Per request | longer prompts | retrieval plus a longer prompt | shorter prompts, maybe a smaller model |
| Updating | edit text | re-index | retrain and redeploy |
| Skills needed | product and domain | search and data engineering | ML engineering and GPUs |

### A path that works in practice

1. Write the prompt and, before anything else, an evaluation set with real examples.
2. Add retrieval for the knowledge the model lacks; measure retrieval recall separately from answer quality.
3. Collect failures and good outputs from real traffic.
4. If format or behaviour is still the bottleneck, train a LoRA adapter on those examples, including cases where the right answer is "not in the context".
5. Re-run the same evaluation for every change, so you know which step actually helped.
