---
id: spring-ai-embeddings
title: You want to replace your embedding model with a cheaper one that has fewer dimensions. What does Spring AI's `EmbeddingModel` give you, and what does the switch really cost?
alsoAsked: How do embeddings work in Spring AI?
followUps:
  - q: Why can't you mix vectors from two embedding models in one index?
    a: >-
      Each model maps text into its own vector space, so a distance between a vector from model A and one from model B
      means nothing, even when the dimension counts match. Queries must be embedded with the same model that embedded the
      documents, which is why a model change means re-embedding everything.
  - q: How does Spring AI avoid sending too much text in one embedding request?
    a: >-
      Vector stores batch documents with a `BatchingStrategy`. The default, `TokenCountBatchingStrategy`, estimates tokens
      with JTokkit and keeps each batch under 8,191 input tokens minus a 10% reserve, and it throws if a single document is
      larger than the limit. Declare your own `BatchingStrategy` bean to match your model's real limit.
  - q: Can you shrink OpenAI embeddings without changing the model?
    a: >-
      Yes. The `text-embedding-3` models accept a `dimensions` parameter, set with
      `spring.ai.openai.embedding.dimensions`, which returns shorter vectors from the same model. It still changes the
      vectors, so the index must be rebuilt at the new size.
difficulty: easy
tags: [rag, llm]
order: 7
answer: >-
  An embedding turns text into a fixed-length vector so that similar meanings land close together, and the vector's
  length is its dimensionality. Spring AI's `EmbeddingModel` gives one interface for every provider: `embed(String)`,
  `embed(List<String>)` for batches, `embed(Document)`, `call(EmbeddingRequest)` for full metadata, and `dimensions()`.
  Boot configures it from properties such as `spring.ai.openai.embedding.model`, and vector stores call it for you
  through a token-aware `BatchingStrategy`. Switching models is one property, but the real cost is the index: vectors
  from different models aren't comparable, so every chunk has to be re-embedded, the vector column or index often has to
  be recreated at the new dimension, and retrieval quality has to be re-checked against an evaluation set. I run that as
  a blue-green migration into a new table and switch reads once quality is confirmed.
---

### Definition

| Method | Returns | Use |
| --- | --- | --- |
| `embed(String text)` | `float[]` | One query or chunk |
| `embed(List<String> texts)` | `List<float[]>` | A batch in one request |
| `embed(Document document)` | `float[]` | Uses `getEmbeddingContent()`, which can include metadata |
| `call(EmbeddingRequest)` | `EmbeddingResponse` | Per-request `EmbeddingOptions` and response metadata |
| `dimensions()` | `int` | Vector length; the default implementation embeds a test string to find it |

Model choice trade-offs:

| Factor | Why it matters |
| --- | --- |
| Dimensions | More dimensions means more storage and slower search; pgvector's HNSW index supports at most 2,000 dimensions |
| Language and domain | Multilingual or code-heavy content needs a model trained for it |
| Hosting | API models cost per token; Ollama or ONNX models run locally |
| Max input tokens | Chunks longer than the limit fail or get truncated |

### Example

```yaml title="application.yml"
spring:
  ai:
    model:
      embedding: openai
    openai:
      embedding:
        model: text-embedding-3-small
        dimensions: 1024
```

```java title="SimilarTickets.java"
@Service
public class SimilarTickets {

    private final EmbeddingModel embeddingModel;

    public SimilarTickets(EmbeddingModel embeddingModel) {
        this.embeddingModel = embeddingModel;
    }

    public double similarity(String a, String b) {
        List<float[]> vectors = embeddingModel.embed(List.of(a, b));
        return cosine(vectors.get(0), vectors.get(1));
    }

    private static double cosine(float[] x, float[] y) {
        double dot = 0, nx = 0, ny = 0;
        for (int i = 0; i < x.length; i++) {
            dot += x[i] * y[i];
            nx += x[i] * x[i];
            ny += y[i] * y[i];
        }
        return dot / (Math.sqrt(nx) * Math.sqrt(ny));
    }
}
```

Matching the batching limit to the model:

```java title="EmbeddingConfig.java"
@Bean
BatchingStrategy batchingStrategy() {
    return new TokenCountBatchingStrategy(EncodingType.CL100K_BASE, 8000, 0.1);
}
```

### Real-life scenario

A team moved 4 million chunks from a 1,536-dimension model to a 1,024-dimension one to cut storage. Changing the property alone made the first ingest fail, because the existing pgvector column was `vector(1536)`. They created a new table at 1,024 dimensions, re-embedded in background batches (about two days, within the provider's rate limits), compared recall@5 on 300 labelled questions, and switched the `VectorStore` bean to the new table. The old table stayed for a week as a rollback.

### Pitfalls

- **Default model surprise**: for OpenAI, `spring.ai.openai.embedding.model` defaults to `text-embedding-ada-002`; set the model explicitly.
- **Changing the model in place**: a mixed index gives meaningless similarity scores and no error.
- **Dimension mismatch**: pgvector creates the column at the configured or detected dimension; a new size means recreating the table.
- **One request per chunk**: embedding chunks one by one is slow and burns rate limit; batch them.
- **Metadata in the embedded text**: some models embed formatted content that includes metadata, depending on `MetadataMode`; know what is actually being embedded.
