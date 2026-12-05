---
id: langchain-debugging-rag
title: Your RAG bot answers confidently from the wrong document. How do you tell a retrieval failure from a generation failure?
followUps:
  - q: What does faithfulness, or groundedness, measure?
    a: >-
      Whether every claim in the answer is supported by the retrieved context, regardless of whether it is true in the
      real world. It is usually scored by an LLM judge that compares the answer with the context. A low score with good
      retrieval means the model is adding facts from its training data or blending sources.
  - q: How do you build an evaluation set when you have no labelled data?
    a: >-
      Start with 30 to 100 real questions from logs or subject experts, note the document and section that answers each,
      and write a short reference answer. You can bootstrap more by having an LLM generate questions from chunks and a
      human review them. Add every production failure to the set so it becomes a regression suite.
  - q: The right chunk is retrieved at rank 9, but you only pass the top 4. What do you do?
    a: >-
      That is a ranking problem, not a recall problem. Retrieve a wider set and add a reranker so the best chunk moves
      up, or add hybrid search if the query contains exact terms. Raising `k` also works but adds cost and noise to the
      prompt.
difficulty: hard
tags: [rag, testing, monitoring, senior]
order: 11
answer: >-
  I split the pipeline and check each half. For the bad question I open the trace in LangSmith, or log the retrieved
  chunks: if the right chunk is not in the top-k, it is a retrieval problem, and I look at chunking, the embedding model,
  filters, hybrid search and reranking. If the right chunk was retrieved but the answer ignored it or mixed in another
  document, it is a generation problem, and I tighten the prompt, reduce or reorder the context and require citations.
  Then I build a small labelled dataset and track retrieval metrics like recall@k and answer metrics like faithfulness
  and correctness, so each fix is measured instead of guessed.
---

### Definition

A RAG answer can fail in two places. **Retrieval** decides which chunks the model sees, and **generation** decides what the model does with them. Fixing the wrong half wastes time: a better prompt cannot rescue missing context, and a better retriever cannot stop a model that ignores good context.

### Debugging by symptom

| What the trace shows | Likely cause | Fix |
| --- | --- | --- |
| Right chunk not retrieved at all | Fact split across chunks, document never ingested, filter excluded it, poor embedding match | Re-chunk, check ingestion and filters, add hybrid search |
| Right chunk retrieved but ranked low | Weak ranking | Rerank a wider candidate set |
| Old and new versions of a policy both retrieved | Stale or duplicate documents | Version and effective-date metadata, filter or delete old versions |
| Right chunk in context, wrong answer | Prompt too loose, too much or conflicting context | Stricter grounding prompt, fewer chunks, best chunk first, citations |
| Answer contains facts not in the context | Hallucination | "Say you don't know", faithfulness checks |

### Metrics

| Stage | Metric | How it is measured |
| --- | --- | --- |
| Retrieval | Hit rate or recall@k | Is the expected source in the top k? |
| Retrieval | MRR | How high is the first relevant chunk? |
| Generation | Faithfulness | LLM judge: is each claim supported by the context? |
| Generation | Correctness | LLM judge or exact checks against a reference answer |
| End to end | Answer relevance | Does the answer address the question? |

### Example: measuring retrieval on its own

```python title="eval_retrieval.py"
from langsmith import Client

client = Client()


def retrieve(inputs: dict) -> dict:
    docs = retriever.invoke(inputs["question"])
    return {"sources": [d.metadata["source"] for d in docs]}


def hit_at_k(outputs: dict, reference_outputs: dict) -> bool:
    return reference_outputs["source"] in outputs["sources"]


client.evaluate(
    retrieve,
    data="rag-golden-set",
    evaluators=[hit_at_k],
    experiment_prefix="hybrid-plus-rerank",
)
```

Running the retriever alone against labelled sources tells you whether a change helped retrieval before you spend tokens on generation.

### Pitfalls

- **Fixing from one example**: a tweak that fixes one question can break ten others; always rerun the dataset.
- **Unchecked judges**: compare LLM-judge scores with a sample of human labels before trusting them.
- **"Confidently wrong" is often a data problem**: duplicate or outdated documents in the index cause more bad answers than the model does.
