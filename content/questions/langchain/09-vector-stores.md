---
id: langchain-vector-stores
title: FAISS, Chroma or pgvector? How do you choose a vector store, and where do metadata filters fit in?
followUps:
  - q: Why must you use the same embedding model for indexing and querying?
    a: >-
      Each model has its own vector space and often its own dimension, so a query vector from another model cannot be
      compared with the stored vectors. Switching models means re-embedding the whole corpus, so record the model name
      and version with the index.
  - q: Does it matter whether the store uses cosine similarity or L2 distance?
    a: >-
      Cosine similarity compares direction only, while L2 distance also depends on vector length. For normalised
      embeddings, which most providers return, they rank results the same way. Scores are still not comparable across
      stores, and some return a distance (lower is better), so a score threshold tuned on one store won't transfer.
  - q: Is it safe to rely on metadata filters for multi-tenant isolation?
    a: >-
      Only if the filter is set on the server from the authenticated user, never taken from the model or the request
      body. Stronger options are a separate collection or namespace per tenant, or row-level security in Postgres, so a
      missing filter fails closed instead of leaking another tenant's documents.
difficulty: medium
tags: [rag, architecture]
order: 9
answer: >-
  An embedding model maps text to a vector so that similar meanings sit close together, and a vector store indexes those
  vectors for nearest-neighbour search alongside each chunk's text and metadata. FAISS is an in-process library that
  suits prototypes and read-mostly indexes, Chroma is an easy embedded or client-server store with metadata filters, and
  pgvector keeps vectors in the Postgres you already run, with SQL, transactions and joins. In LangChain they share one
  interface (`add_documents`, `similarity_search`, `as_retriever`), so I start simple and choose by scale, operations and
  filtering needs. Metadata filters such as tenant, department or date narrow the search, which is how you enforce access
  rules and freshness.
---

### Definition

An **embedding** is a fixed-length vector for a piece of text. A **vector store** saves those vectors with the original text and metadata and answers "which stored vectors are closest to this query vector?", usually with an approximate nearest-neighbour index such as HNSW.

### Choosing a store

| Store | Runs as | Good for | Watch out for |
| --- | --- | --- | --- |
| `InMemoryVectorStore` | Python process | Tests, demos | Lost on restart |
| FAISS | In-process library, index saved to disk | Fast local search, read-mostly data | No server; limited filtering; you handle updates and persistence |
| Chroma | Embedded or client-server | Prototypes to mid-size apps, metadata filters | You operate it at scale |
| pgvector (`langchain-postgres`) | Postgres extension | Apps already on Postgres; joins, transactions, row-level security | Index tuning (HNSW or IVFFlat) and memory at large scale |
| Managed (Pinecone, Qdrant, Weaviate, OpenSearch, …) | Hosted service | Large scale, built-in hybrid search | Cost and another vendor |

### Example: filtered search with Chroma

```python title="filtered_search.py"
from langchain_chroma import Chroma
from langchain_openai import OpenAIEmbeddings

store = Chroma(
    collection_name="hr_docs",
    embedding_function=OpenAIEmbeddings(model="text-embedding-3-small"),
    persist_directory="./chroma",
)

results = store.similarity_search_with_score(
    "How many weeks of parental leave do I get?",
    k=4,
    filter={"$and": [{"country": "IN"}, {"year": {"$gte": 2025}}]},
)
for doc, score in results:
    print(round(score, 3), doc.metadata["source"])

retriever = store.as_retriever(
    search_kwargs={"k": 4, "filter": {"tenant_id": current_user.tenant_id}}
)
```

With `langchain-postgres`, `PGVectorStore` supports similar operators (`$eq`, `$in`, `$gte`, `$and`, …) on metadata columns you declare when creating the table.

### Pitfalls

- **Filter syntax differs per store**; wrap retrieval in one function so the rest of the app does not care.
- **Filters with approximate indexes** can return fewer than `k` results when the filter is very selective; check the store's pre-filter versus post-filter behaviour.
- **Fixed dimensions**: a collection or table is tied to one embedding size, so a model change means a new index.
- **Score thresholds**: tune them per store and per embedding model; there is no universal "0.8 means relevant".
