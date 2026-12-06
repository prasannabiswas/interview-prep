---
id: spring-ai-rag-advisors
title: When would you use `QuestionAnswerAdvisor` and when `RetrievalAugmentationAdvisor`, and what does each do when retrieval finds nothing?
alsoAsked: How do you do RAG in Spring AI?
followUps:
  - q: How do you return citations with the answer?
    a: >-
      Both advisors put the retrieved documents into the response. `QuestionAnswerAdvisor` adds them to the
      `ChatResponse` metadata under `QuestionAnswerAdvisor.RETRIEVED_DOCUMENTS`, and `RetrievalAugmentationAdvisor` uses
      `RetrievalAugmentationAdvisor.DOCUMENT_CONTEXT`. Read them from `chatResponse().getMetadata()` and return each
      document's `source` and `page` metadata next to the text.
  - q: Why does a follow-up question like "and what about Germany?" retrieve nothing useful?
    a: >-
      Both advisors search with the latest user message only, and on its own it has no subject. Add a
      `CompressionQueryTransformer`, which uses the conversation history to rewrite the follow-up into a standalone query
      such as "parental leave policy in Germany" before retrieval.
  - q: Which dependencies do the two advisors need?
    a: >-
      `QuestionAnswerAdvisor` (and `VectorStoreChatMemoryAdvisor`) live in `spring-ai-vector-store-advisor`, renamed from
      `spring-ai-advisors-vector-store` in 2.0. `RetrievalAugmentationAdvisor` and the RAG modules live in `spring-ai-rag`.
difficulty: medium
tags: [rag, spring]
order: 10
answer: >-
  `QuestionAnswerAdvisor` is naive RAG in one advisor: it runs a similarity search with the user's text and a
  `SearchRequest` (topK, threshold, filter), puts the chunks into the user message through a template with `query` and
  `question_answer_context` placeholders, and calls the model. `RetrievalAugmentationAdvisor` is modular RAG: optional
  query transformers such as rewrite, compression or translation, an optional query expander for multi-query, a
  `DocumentRetriever`, a `DocumentJoiner`, document post-processors for re-ranking or filtering, and a `QueryAugmenter`.
  I start with `QuestionAnswerAdvisor` for a simple FAQ bot and move to `RetrievalAugmentationAdvisor` when I need
  follow-up handling, multiple sources or re-ranking. On empty retrieval, `QuestionAnswerAdvisor` still calls the model
  with an empty context and its template asks it to say it can't answer. `RetrievalAugmentationAdvisor`'s default
  `ContextualQueryAugmenter` doesn't allow empty context and replaces the prompt with an instruction to politely decline,
  unless I set `allowEmptyContext(true)`.
---

### Definition

| | `QuestionAnswerAdvisor` | `RetrievalAugmentationAdvisor` |
| --- | --- | --- |
| Module | `spring-ai-vector-store-advisor` | `spring-ai-rag` |
| Pattern | Naive RAG | Modular RAG (pre-retrieval, retrieval, post-retrieval, generation) |
| Source | One `VectorStore` | Any `DocumentRetriever`: vector store, search engine, your own database |
| Query handling | The user text as-is | `QueryTransformer`s and a `QueryExpander` |
| Runtime filter | `QuestionAnswerAdvisor.FILTER_EXPRESSION` | `VectorStoreDocumentRetriever.FILTER_EXPRESSION` |
| Empty context | Calls the model; the template says to admit it can't answer | Declines by default; `allowEmptyContext(true)` to answer anyway |
| Documents in the response | `RETRIEVED_DOCUMENTS` | `DOCUMENT_CONTEXT` |

The modules of `RetrievalAugmentationAdvisor`:

| Stage | Interface | Built-ins |
| --- | --- | --- |
| Query transformation | `QueryTransformer` | `RewriteQueryTransformer`, `CompressionQueryTransformer`, `TranslationQueryTransformer` |
| Query expansion | `QueryExpander` | `MultiQueryExpander` |
| Retrieval | `DocumentRetriever` | `VectorStoreDocumentRetriever` |
| Join | `DocumentJoiner` | `ConcatenationDocumentJoiner` (dedupes, keeps first) |
| Post-processing | `DocumentPostProcessor` | Your own re-ranker; 2.1 adds `DecisionDocumentReranker` and `DecisionDocumentFilter` |
| Augmentation | `QueryAugmenter` | `ContextualQueryAugmenter` |

### Example

The simple version:

```java title="FaqConfig.java"
@Bean
ChatClient faqClient(ChatClient.Builder builder, VectorStore vectorStore) {
    return builder
        .defaultAdvisors(QuestionAnswerAdvisor.builder(vectorStore)
            .searchRequest(SearchRequest.builder().topK(5).similarityThreshold(0.6).build())
            .build())
        .build();
}
```

The modular version, with follow-up handling and an explicit empty-context reply:

```java title="PolicyRagConfig.java"
@Bean
ChatClient policyClient(ChatClient.Builder builder, VectorStore vectorStore) {
    ChatClient.Builder rewriter = builder.clone()
        .defaultOptions(OpenAiChatOptions.builder().temperature(0.0));

    Advisor rag = RetrievalAugmentationAdvisor.builder()
        .queryTransformers(CompressionQueryTransformer.builder().chatClientBuilder(rewriter).build())
        .documentRetriever(VectorStoreDocumentRetriever.builder()
            .vectorStore(vectorStore)
            .topK(6)
            .similarityThreshold(0.5)
            .build())
        .queryAugmenter(ContextualQueryAugmenter.builder()
            .emptyContextPromptTemplate(new PromptTemplate("""
                The policy library has nothing on this question.
                Tell the user you couldn't find it and suggest contacting hr@acme.example.
                """))
            .build())
        .build();

    return builder.defaultAdvisors(rag).build();
}
```

```java title="PolicyController.java"
ChatResponse response = policyClient.prompt().user(question).call().chatResponse();

@SuppressWarnings("unchecked")
List<Document> sources = (List<Document>) response.getMetadata().get(RetrievalAugmentationAdvisor.DOCUMENT_CONTEXT);

return new Answer(response.getResult().getOutput().getText(),
        sources.stream().map(d -> d.getMetadata().get("source") + " p." + d.getMetadata().get("page_number")).toList());
```

For `CompressionQueryTransformer` to see earlier turns, a memory advisor has to run before the RAG advisor so the history is in the prompt.

### Real-life scenario

An internal HR bot on `QuestionAnswerAdvisor` handled first questions well but failed on follow-ups: "and for part-time staff?" retrieved random chunks and the model improvised. Switching to `RetrievalAugmentationAdvisor` with a `CompressionQueryTransformer` turned follow-ups into standalone queries. A custom empty-context template replaced the generic refusal with a pointer to the HR mailbox, which cut "the bot is broken" tickets.

### Pitfalls

- **Query transformers on a creative model**: they make an extra LLM call; give them a low-temperature builder, as the docs recommend.
- **`allowEmptyContext(true)` by habit**: the model then answers from its own training data with your company's authority.
- **Filters replace each other**: a per-request filter overrides the retriever's configured filter; include tenant clauses every time.
- **Latency stacking**: each transformer and expander is a model call before retrieval even starts.
- **Advisor order**: the RAG advisors default to order 0, which is inside the tool loop, so with tools they retrieve again on every round; memory must run before RAG if transformers need the history.
