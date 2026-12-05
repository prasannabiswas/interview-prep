---
id: langchain-advanced-retrieval
title: Similarity search keeps returning near-duplicate chunks and misses exact product codes. Which retrieval techniques would you reach for?
followUps:
  - q: What does reciprocal rank fusion do, and why not just add the scores?
    a: >-
      RRF scores each document by summing `1 / (k + rank)` over the result lists it appears in, with `k` around 60, so
      it only uses ranks. BM25 scores and cosine similarities are on different scales, so adding them raw lets one
      retriever dominate. Rank-based fusion avoids calibrating them against each other.
  - q: Why is a cross-encoder reranker more accurate than the first-stage retriever, and why not use it alone?
    a: >-
      A bi-encoder embeds the query and the document separately, while a cross-encoder reads them together and scores how
      well the document answers the query, which captures much finer relevance. It needs one model call per
      query-document pair, so it is far too slow for the whole corpus. It belongs on a shortlist from a cheap retriever.
  - q: What is HyDE?
    a: >-
      Hypothetical Document Embeddings: the LLM writes a plausible answer to the question, and you embed that instead of
      the question, because answer-shaped text sits closer to real answer chunks. It helps short or vague queries but
      adds an LLM call and can drift when the model guesses the wrong domain.
difficulty: hard
tags: [rag, performance, senior]
order: 10
answer: >-
  For near-duplicates I use MMR (maximal marginal relevance), which fetches more candidates and then picks results that
  are relevant but different from each other. Dense embeddings are weak at exact terms like SKUs, error codes and names,
  so I add hybrid search: BM25 keyword search alongside vector search, merged with reciprocal rank fusion. On top of that
  I retrieve a wide set, say 20 to 50, and rerank it with a cross-encoder or a rerank API down to the best four or five.
  Multi-query or query rewriting helps when users phrase questions differently from the documents.
note: >-
  In LangChain 1.x the `MultiQueryRetriever`, `EnsembleRetriever` and `ContextualCompressionRetriever` wrappers moved to
  `langchain-classic`, which is in maintenance mode. They still work, but many teams now write the same steps as a few
  functions or LangGraph nodes, or use the vector database's built-in hybrid search. Know the techniques first; the
  classes are one way to wire them.
---

### Definition

| Technique | Fixes | Cost |
| --- | --- | --- |
| MMR (`search_type="mmr"`) | Near-duplicate results | Small |
| Hybrid search (BM25 + vectors, fused with RRF) | Exact keywords, codes, names | A keyword index |
| Multi-query or query rewriting | Vocabulary mismatch, vague questions | An extra LLM call |
| Reranking (cross-encoder or a rerank API) | Right chunk retrieved but ranked too low | One scoring call per candidate |
| Contextual compression | Irrelevant text inside long chunks | An LLM or embedding call per chunk |
| Metadata filtering or self-query | "only 2025 policies" style constraints | Filter extraction from the question |

### Example: hybrid search plus reranking

```python title="retrievers.py"
from langchain_classic.retrievers import ContextualCompressionRetriever, EnsembleRetriever
from langchain_classic.retrievers.document_compressors import CrossEncoderReranker
from langchain_community.cross_encoders import HuggingFaceCrossEncoder
from langchain_community.retrievers import BM25Retriever

dense = vector_store.as_retriever(
    search_type="mmr",
    search_kwargs={"k": 20, "fetch_k": 60, "lambda_mult": 0.6},
)

keyword = BM25Retriever.from_documents(chunks)
keyword.k = 20

hybrid = EnsembleRetriever(retrievers=[keyword, dense], weights=[0.4, 0.6])

reranker = CrossEncoderReranker(
    model=HuggingFaceCrossEncoder(model_name="BAAI/bge-reranker-base"),
    top_n=5,
)
retriever = ContextualCompressionRetriever(base_compressor=reranker, base_retriever=hybrid)

docs = retriever.invoke("Error E-4021 on the RX-200 printer")
```

`lambda_mult` runs from 0 (most diverse) to 1 (pure relevance). `EnsembleRetriever` fuses the two lists with weighted reciprocal rank fusion.

### Example: multi-query

```python title="multi_query.py"
from langchain_classic.retrievers.multi_query import MultiQueryRetriever

multi = MultiQueryRetriever.from_llm(retriever=vector_store.as_retriever(), llm=model)
docs = multi.invoke("Can I expense a taxi to the airport?")
```

The LLM writes several rephrasings, each is searched, and the unique results are merged.

### Pitfalls

- **Latency stacks up**: every stage adds time; measure recall@k and latency before and after each change.
- **In-memory BM25 does not scale**: in production use the database's hybrid search (Postgres full-text plus pgvector, OpenSearch, Qdrant, Weaviate).
- **Reranking cannot recover what was never retrieved**: widen the first stage before tuning the reranker.
