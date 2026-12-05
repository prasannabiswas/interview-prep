---
id: transformers-embeddings-semantic-search
title: How would you build semantic search with sentence-transformers, and why not just average BERT's token outputs?
followUps:
  - q: Users search for order IDs and SKU codes, and semantic search misses them. What do you do?
    a: >-
      Embeddings blur exact strings, so add lexical search (BM25) and fuse the two ranked lists, for example with
      reciprocal rank fusion, or route ID-shaped queries straight to an exact-match lookup.
  - q: How do you evaluate retrieval before plugging it into RAG?
    a: >-
      Build a labelled set of real queries with their relevant chunks and measure recall@k, MRR or nDCG for each
      embedding model and chunking setting. Retrieval recall caps answer quality, so measure it separately from
      generation.
  - q: When would you fine-tune the embedding model?
    a: >-
      When off-the-shelf models confuse your domain terms or your idea of relevance differs from theirs, as with legal
      clauses or internal jargon. A few thousand (query, relevant passage) pairs trained with a contrastive loss and
      in-batch negatives often lift recall substantially.
difficulty: medium
tags: [rag, llm]
order: 20
answer: >-
  I'd use a bi-encoder from sentence-transformers to turn every document chunk into a fixed-size vector once, store the
  vectors in a vector index, embed each query at request time and return the nearest chunks by cosine similarity. Then
  I'd optionally rerank the top 20–100 hits with a cross-encoder, which reads the query and document together and is
  much more accurate but far too slow to run over the whole corpus. Raw BERT outputs, averaged or taken from `[CLS]`,
  make poor sentence embeddings because BERT was never trained to place similar sentences close together;
  sentence-transformers models are fine-tuned contrastively on paired data so that distance actually means similar
  meaning. Model choice matters: pick one trained for short-query-to-passage retrieval and test it on your own queries.
---

### The pipeline

```text title="Offline indexing and online search"
offline:  documents → chunk (a few hundred tokens, some overlap) → encode → vector index (FAISS, pgvector, Qdrant…)
online:   query → encode → top-k by cosine similarity → rerank with a cross-encoder → results or LLM context
```

### In code

```python title="Bi-encoder retrieval plus cross-encoder reranking"
from sentence_transformers import CrossEncoder, SentenceTransformer

docs = [
    "Refunds go back to the original payment method within 7 days.",
    "You can change your delivery address until the order is dispatched.",
    "Our support team is available from 9am to 6pm IST.",
]

embedder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
doc_embeddings = embedder.encode_document(docs)

query = "When will I get my money back?"
query_embedding = embedder.encode_query(query)
scores = embedder.similarity(query_embedding, doc_embeddings)[0]
top = scores.argsort(descending=True)[:2].tolist()

reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
ranked = reranker.rank(query, [docs[i] for i in top])
print([docs[top[hit["corpus_id"]]] for hit in ranked])
```

`encode_query` and `encode_document` add the right instruction prefix for models that define one (E5-style "query:" and "passage:"), and fall back to plain `encode` otherwise.

### Why not mean-pooled BERT

- BERT's pretraining never asked it to make similar sentences close in vector space, so its pooled outputs cluster in a narrow cone where almost every pair looks similar.
- The Sentence-BERT paper found averaged BERT embeddings did worse than averaged GloVe word vectors on semantic similarity benchmarks.
- Sentence-transformers models are trained with contrastive losses (for example, multiple negatives ranking with in-batch negatives) on question-answer, paraphrase and search pairs.

### Bi-encoder versus cross-encoder

| | Bi-encoder | Cross-encoder |
| --- | --- | --- |
| Input | query and document encoded separately | the pair encoded together |
| Precompute documents | yes | no |
| Over a million documents | milliseconds with an ANN index | infeasible |
| Accuracy | good | better |
| Role | retrieval | reranking the top few dozen |

### Pitfalls

- Queries and documents must be embedded by the same model; switching models means re-embedding the whole corpus.
- Every model has a maximum input length (all-MiniLM-L6-v2 truncates at 256 word pieces), so chunk to fit it.
- Use cosine similarity, or normalise vectors before using dot product.
- Evaluate with labelled queries; nearest-neighbour results always look plausible in a demo.
