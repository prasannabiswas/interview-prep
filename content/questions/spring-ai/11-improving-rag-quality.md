---
id: spring-ai-improving-rag-quality
title: Your RAG bot retrieves the wrong chunks for follow-up questions and misses exact codes like `ZX-4410`. How do you improve retrieval in Spring AI, and prove it worked?
alsoAsked: How do you tune a RAG pipeline in Spring AI?
followUps:
  - q: Spring AI has no built-in hybrid search module. How would you add keyword search?
    a: >-
      `RetrievalAugmentationAdvisor` takes one `DocumentRetriever`, so write one that runs both the vector search and a
      keyword query, for example Postgres full-text search or the store's native client from
      `vectorStore.getNativeClient()`, and fuses the two ranked lists with reciprocal rank fusion. The built-in
      `ConcatenationDocumentJoiner` only concatenates and removes duplicates, so a custom `DocumentJoiner` is also the
      place for RRF across expanded queries. Some stores offer hybrid queries natively.
  - q: How do you tell a retrieval failure from a generation failure?
    a: >-
      Log the retrieved documents for each evaluation question; Spring AI puts them in the response metadata under
      `DOCUMENT_CONTEXT` or `RETRIEVED_DOCUMENTS`. If the right chunk isn't in the top k, fix retrieval: chunking, query
      rewriting, hybrid search, filters. If it is there but the answer is wrong, fix generation: the prompt, chunk order,
      fewer distracting chunks or a stronger model.
  - q: Where does re-ranking go in Spring AI, and what does it cost?
    a: >-
      In a `DocumentPostProcessor` on `RetrievalAugmentationAdvisor`. Retrieve a wide set, such as 30 candidates, then
      score them with a cross-encoder or a model and keep the best 5. Spring AI 2.1 adds `DecisionDocumentReranker`, which
      asks a decision model one yes/no question per document, so 20 candidates means 20 calls, four at a time by default.
      Budget the latency.
  - q: What does `MultiQueryExpander` change in the flow?
    a: >-
      It asks a model for several rephrasings of the query, three by default plus the original, retrieves for each one,
      and the joiner merges the results. That raises recall for vague or multi-part questions, at the cost of one extra
      model call and several searches per request.
difficulty: hard
tags: [rag, performance, senior]
order: 11
answer: >-
  I start with an evaluation set, not a tweak: 100 to 300 real questions with the chunk or answer that should come
  back, scored for recall@k on retrieval and for faithfulness on the answer. Follow-ups fail because retrieval sees only
  the last message, so I add a `CompressionQueryTransformer` to `RetrievalAugmentationAdvisor` to rewrite them into
  standalone queries, and `RewriteQueryTransformer` or `MultiQueryExpander` for vague questions. Exact codes fail
  because embeddings blur rare tokens, so I add keyword search in a custom `DocumentRetriever` and fuse the vector and
  keyword rankings with reciprocal rank fusion. Then I retrieve wide and re-rank narrow in a
  `DocumentPostProcessor`, tune chunk size and overlap on the eval set, and apply metadata filters to cut noise. Every
  change runs against the same set, together with `RelevancyEvaluator` or `FactCheckingEvaluator` in CI, so I keep only
  changes that move the numbers.
---

### Definition

| Symptom | Likely cause | Spring AI lever |
| --- | --- | --- |
| Follow-ups retrieve noise | Query lacks the subject from earlier turns | `CompressionQueryTransformer` |
| Verbose or chatty questions | Irrelevant words dilute the query embedding | `RewriteQueryTransformer` |
| Question in another language | Embedding model trained on one language | `TranslationQueryTransformer` |
| Vague or multi-part questions | One query can't cover all aspects | `MultiQueryExpander` plus a `DocumentJoiner` |
| Exact codes, names, SKUs missed | Dense vectors blur rare tokens | Keyword retriever plus reciprocal rank fusion in a custom joiner |
| Right chunk at rank 9, `topK` is 5 | Weak ranking | Retrieve 30, re-rank to 5 with a `DocumentPostProcessor` |
| Facts cut in half | Chunk boundaries | Smaller chunks, `chunkOverlap`, sections instead of fixed windows |
| Answers from the wrong product or region | No scoping | Metadata filters |
| Injected text in documents | Untrusted content | Screen chunks; 2.1's `DecisionDocumentFilter` flags prompt injection |

### Example

A custom joiner that applies reciprocal rank fusion across queries and retrievers:

```java title="RrfDocumentJoiner.java"
public class RrfDocumentJoiner implements DocumentJoiner {

    private static final int K = 60;

    @Override
    public List<Document> join(Map<Query, List<List<Document>>> documentsForQuery) {
        Map<String, Double> scores = new HashMap<>();
        Map<String, Document> byId = new HashMap<>();
        for (List<List<Document>> rankings : documentsForQuery.values()) {
            for (List<Document> ranking : rankings) {
                for (int rank = 0; rank < ranking.size(); rank++) {
                    Document d = ranking.get(rank);
                    scores.merge(d.getId(), 1.0 / (K + rank + 1), Double::sum);
                    byId.putIfAbsent(d.getId(), d);
                }
            }
        }
        return scores.entrySet().stream()
            .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
            .map(e -> byId.get(e.getKey()))
            .toList();
    }
}
```

Wiring it together:

```java title="TunedRagConfig.java"
@Bean
Advisor tunedRag(ChatClient.Builder builder, VectorStore vectorStore, KeywordRetriever keywordRetriever,
        DocumentPostProcessor reranker) {
    ChatClient.Builder helper = builder.clone().defaultOptions(OpenAiChatOptions.builder().temperature(0.0));

    DocumentRetriever vector = VectorStoreDocumentRetriever.builder()
        .vectorStore(vectorStore)
        .topK(30)
        .build();

    return RetrievalAugmentationAdvisor.builder()
        .queryTransformers(CompressionQueryTransformer.builder().chatClientBuilder(helper).build())
        .queryExpander(MultiQueryExpander.builder().chatClientBuilder(helper).numberOfQueries(3).build())
        .documentRetriever(new HybridRetriever(vector, keywordRetriever))
        .documentJoiner(new RrfDocumentJoiner())
        .documentPostProcessors(reranker)
        .build();
}
```

`RetrievalAugmentationAdvisor` takes a single `DocumentRetriever`, so `HybridRetriever` runs the vector search and a Postgres full-text query (`KeywordRetriever`) for each query and fuses the two lists with the same RRF formula. The advisor runs the expanded queries in parallel on its task executor, and `RrfDocumentJoiner` then fuses the per-query lists before the re-ranker sees them.

### Real-life scenario

A parts distributor's bot answered "Is ZX-4410 compatible with the 2024 frame?" with details about ZX-4401. The eval set showed recall@5 of 0.61 overall and 0.22 for questions containing part numbers. Adding a Postgres full-text retriever fused with RRF raised part-number recall to 0.88, and a compression transformer fixed most follow-up failures. Re-ranking 30 candidates down to 5 lifted overall recall@5 to 0.84 and cut the prompt size, which paid for the re-ranker's latency.

### Pitfalls

- **Tuning by vibes**: without a fixed evaluation set, a change that fixes one demo question can quietly break twenty others.
- **Raising `topK` to fix recall**: more chunks means more noise and cost, and models use facts buried in the middle of a long context less reliably. Re-rank instead.
- **Ignoring the data**: bad extraction, such as tables flattened into text or repeated headers, often matters more than the retriever.
- **Stacking LLM steps**: a transformer, an expander and a model-based re-ranker can add three or more model calls per question; measure p95 latency.
- **Judging with the same model**: an LLM judge shares the generator's blind spots; use a different model and spot-check by hand.
