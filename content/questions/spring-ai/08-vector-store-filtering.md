---
id: spring-ai-vector-store-filtering
title: Your RAG endpoint answers confidently from documents the user isn't allowed to see. How do you fix it with Spring AI's `VectorStore` and metadata filters?
alsoAsked: How do SearchRequest, topK, similarity threshold and filter expressions work in Spring AI?
followUps:
  - q: You set a tenant filter on the `QuestionAnswerAdvisor` builder and pass `type == 'faq'` per request. What gets searched?
    a: >-
      Only `type == 'faq'`, across all tenants. A filter passed with `QuestionAnswerAdvisor.FILTER_EXPRESSION` replaces
      the builder's filter instead of being combined with it, and `VectorStoreDocumentRetriever` behaves the same way.
      Always build the complete expression on the server, tenant clause included, for every request.
  - q: What does `similarityThreshold` mean, and what is a sensible default?
    a: >-
      It is a minimum similarity score between 0 and 1; the default is 0.0, which accepts everything, so `topK` alone
      decides. Scores depend on the embedding model and the distance type, so pick the threshold from your own evaluation
      data rather than copying 0.75 from a tutorial.
  - q: Should every tenant get its own table or collection instead of a filter?
    a: >-
      For a few large or regulated tenants, yes: a separate table or index gives hard isolation, separate deletion and
      separate sizing. For many small tenants a shared index with a mandatory tenant filter is simpler and cheaper.
      Either way, the tenant must come from the security context, never from the prompt.
difficulty: medium
tags: [rag, databases, security]
order: 8
answer: >-
  The vector store only ranks by similarity, so permissions have to be applied as a filter at query time. At ingestion I
  stamp every chunk with metadata such as `tenantId`, `visibility` and allowed groups. At query time I build a filter
  from the authenticated user, either with `FilterExpressionBuilder` or the portable text syntax such as
  `tenantId == 'acme' && visibility in ['public', 'staff']`, and Spring AI translates it into each store's native query
  for pgvector, Redis, Elasticsearch and others. With `VectorStoreDocumentRetriever` I pass a `Supplier<Filter.Expression>`
  that reads the current tenant on every call. The trap is that a per-request `FILTER_EXPRESSION` replaces the
  configured filter instead of combining with it, so the tenant clause must be part of every expression. The filter
  never comes from the model or the request body, and I add a test that a user from tenant A gets nothing from
  tenant B.
---

### Definition

| API | Purpose |
| --- | --- |
| `VectorStore` | `add`, `delete(ids)`, `delete(filter)`, `similaritySearch`; extends `DocumentWriter` and `VectorStoreRetriever` |
| `VectorStoreRetriever` | Read-only view; inject this where code should only search |
| `SearchRequest` | `query`, `topK` (default 4), `similarityThreshold` (default 0.0), `filterExpression` |
| `FilterExpressionBuilder` | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `nin`, `and`, `or`, `not`, `isNull`, `isNotNull` |
| Text filters | `"country == 'UK' && year >= 2020"`, `"genre in ['comedy', 'drama']"` |
| `upsert(List<EmbeddedDocument>)` | Write vectors you computed yourself; replaces by id; opt-in per store |

Stores include pgvector, Redis, Elasticsearch, OpenSearch, MongoDB Atlas, Neo4j, Qdrant, Weaviate, Milvus, Chroma, Pinecone, Oracle, Cassandra, Typesense and S3 Vectors. Starters are named `spring-ai-starter-vector-store-<store>`.

### Example

```yaml title="application.yml"
spring:
  ai:
    vectorstore:
      pgvector:
        initialize-schema: true
        index-type: HNSW
        distance-type: COSINE_DISTANCE
        dimensions: 1536
```

```java title="PolicyIngest.java"
Document chunk = new Document(text, Map.of(
        "tenantId", tenantId,
        "visibility", "staff",
        "source", fileName));
vectorStore.add(List.of(chunk));
```

```java title="TenantRagConfig.java"
@Configuration
class TenantRagConfig {

    @Bean
    Advisor tenantRag(VectorStore vectorStore, CurrentUser currentUser) {
        var b = new FilterExpressionBuilder();
        return RetrievalAugmentationAdvisor.builder()
            .documentRetriever(VectorStoreDocumentRetriever.builder()
                .vectorStore(vectorStore)
                .topK(6)
                .similarityThreshold(0.55)
                .filterExpression(() -> b.and(
                        b.eq("tenantId", currentUser.tenantId()),
                        b.in("visibility", currentUser.visibilities().toArray()))
                    .build())
                .build())
            .build();
    }
}
```

The supplier runs on every retrieval, so `CurrentUser` should be request-scoped or read the Spring Security context. A plain search with a text filter:

```java title="DirectSearch.java"
List<Document> hits = vectorStore.similaritySearch(SearchRequest.builder()
    .query("parental leave in Germany")
    .topK(5)
    .filterExpression("tenantId == '" + tenantId + "' && visibility in ['public', 'staff']")
    .build());
```

If you build text filters by string concatenation, the tenant id must come from a trusted source, never user input; the builder API avoids quoting problems.

### Real-life scenario

An HR assistant for many customers stored every policy in one pgvector table with a `tenantId` field. The `QuestionAnswerAdvisor` had a tenant filter on the builder, and a later feature passed `QuestionAnswerAdvisor.FILTER_EXPRESSION` with `category == 'benefits'` per request. That expression replaced the tenant filter, and for two weeks benefit questions could be answered from other companies' documents. The fix built the full `tenantId == ... && category == ...` expression on every request, and a test now seeds two tenants and asserts that no foreign `tenantId` ever appears in the retrieved documents.

### Pitfalls

- **Filters replace, not merge**: a request-level filter overrides the configured one in `QuestionAnswerAdvisor` and `VectorStoreDocumentRetriever`.
- **Letting the model choose filters**: a tool or prompt that lets the model set `tenantId` is a privilege-escalation path.
- **Missing metadata**: a chunk ingested without `tenantId` never matches a tenant filter and quietly disappears from search. Validate metadata at ingestion.
- **Unsupported operators**: `IS NULL` and `IS NOT NULL` aren't implemented in every store.
- **Threshold copied from a tutorial**: scores vary by model and distance type; tune with your data.
- **Deletes without filters**: `delete(filter)` with a too-broad expression can wipe several tenants' data.
