---
id: langchain-langsmith
title: You changed a prompt and the answers feel better. How would you prove it with LangSmith before shipping?
followUps:
  - q: Can you use LangSmith without LangChain?
    a: >-
      Yes. The `langsmith` SDK has a `@traceable` decorator and wrappers such as `wrap_openai` for plain provider
      clients, so you can trace and evaluate any Python or TypeScript code. LangChain and LangGraph simply send traces
      automatically once tracing is enabled.
  - q: How do you make LLM-as-judge evaluations trustworthy?
    a: >-
      Give the judge a narrow rubric with a clear scale and a reference answer, use a strong model at temperature 0, and
      ask for reasoning before the score. Check it against a sample of human labels and adjust until they agree, and
      avoid having a model grade its own outputs where you can.
  - q: What should you be careful about when tracing production traffic?
    a: >-
      Traces contain prompts, retrieved documents and outputs, so they can hold PII and confidential data. Mask or redact
      sensitive fields before they are sent, set retention periods, restrict project access, and sample traffic if volume
      or cost is high.
difficulty: medium
tags: [monitoring, testing, llm]
order: 18
answer: >-
  First I turn on tracing with environment variables (`LANGSMITH_TRACING=true` and an API key), so every run records each
  step's inputs, outputs, latency, tokens and errors. For the change itself I run an offline evaluation: a dataset of
  representative inputs with reference outputs, a target function that calls the app, and evaluators ranging from code
  checks to LLM-as-judge for correctness or faithfulness. I run the old and new prompt as two experiments on the same
  dataset, compare scores, latency and cost side by side, and read the examples that got worse. After release I keep
  scoring sampled production traces with online evaluators and add bad cases back into the dataset.
---

### Definition

LangSmith is LangChain's platform for observing and testing LLM apps.

| Feature | Use |
| --- | --- |
| Tracing | A tree of every step in a request, with inputs, outputs, tokens, latency and errors |
| Datasets | Examples with inputs and optional reference outputs |
| Experiments (`evaluate`) | Run a target over a dataset and score it with evaluators |
| Online evaluation and monitoring | Score sampled production traces; dashboards for latency, cost and errors |
| Prompt hub and playground | Version prompts and try changes against examples |
| Annotation queues | Human review and labelling |

### Setup

```bash title=".env"
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=your-key-from-a-secret-manager
LANGSMITH_PROJECT=support-bot-staging
```

### Example: comparing a prompt change

```python title="eval_prompt_change.py"
from langsmith import Client
from openevals.llm import create_llm_as_judge
from openevals.prompts import CORRECTNESS_PROMPT

client = Client()

correctness_judge = create_llm_as_judge(
    prompt=CORRECTNESS_PROMPT,
    model="openai:gpt-4.1",
    feedback_key="correctness",
)


def correctness(inputs: dict, outputs: dict, reference_outputs: dict):
    return correctness_judge(inputs=inputs, outputs=outputs, reference_outputs=reference_outputs)


def cites_a_source(outputs: dict) -> bool:
    return "[1]" in outputs["answer"]


def run_v2(inputs: dict) -> dict:
    return {"answer": chain_v2.invoke(inputs["question"])}


client.evaluate(
    run_v2,
    data="support-golden-set",
    evaluators=[correctness, cites_a_source],
    experiment_prefix="prompt-v2",
    max_concurrency=4,
)
```

Run the same script with the current chain under another prefix, then compare the two experiments in the LangSmith UI.

### Pitfalls

- **Tiny datasets**: with 10 examples, one flaky answer swings the score; aim for dozens to hundreds and repeat runs.
- **Judge bias**: judges favour long answers and their own model family; calibrate against human labels.
- **Only scoring final answers for agents**: also evaluate the trajectory (which tools were called, in what order).
- **Sensitive data in traces**: mask PII before it leaves your system.
