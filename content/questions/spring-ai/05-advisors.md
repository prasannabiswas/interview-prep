---
id: spring-ai-advisors
title: Every LLM call must be logged, screened for card numbers and given retrieved context, in a fixed order. How does the advisor chain work, and how do you write your own?
alsoAsked: What are advisors in Spring AI and how is their order decided?
followUps:
  - q: An advisor with order 0 and one with order 100 both log the response. Which logs first?
    a: >-
      The order-100 advisor. The chain is a stack: lower order runs first on the way in and last on the way out, so the
      order-0 advisor sees the request first and the final response last. If you need to be first on both sides, use two
      advisors with different orders and share state through the advisor context.
  - q: Where do advisors sit relative to the tool-calling loop?
    a: >-
      `ToolCallingAdvisor` is auto-registered at `Ordered.HIGHEST_PRECEDENCE + 300`. Advisors with a lower order run once
      per user request, outside the loop; advisors with a higher order run again on every tool round, because the
      tool advisor re-enters the rest of the chain with `CallAdvisorChain.copy(this)`. Choose the order based on whether
      your advisor should see each round or only the final answer.
  - q: How do you pass a per-request value, such as a tenant id, to an advisor?
    a: >-
      Set it with `.advisors(a -> a.param("tenantId", tenantId))` on the request. The advisor reads it from
      `chatClientRequest.context()`, and it travels on to later advisors and into the response's context. Built-in keys
      include `MemoryAdvisor.CONVERSATION_ID` and `QuestionAnswerAdvisor.FILTER_EXPRESSION`.
difficulty: medium
tags: [spring, architecture, llm]
order: 5
answer: >-
  Advisors are interceptors around every `ChatClient` call, much like servlet filters. A `CallAdvisor` implements
  `adviseCall(ChatClientRequest, CallAdvisorChain)` and a `StreamAdvisor` implements `adviseStream` with a `Flux`; each
  can change the request, call `chain.nextCall(...)`, change the response, or skip the chain entirely and answer itself.
  Order comes from `getOrder()`: lower values run first on the request and last on the response, and the framework adds
  the final advisor that calls the model. Built-ins include `SimpleLoggerAdvisor`, `SafeGuardAdvisor`,
  `QuestionAnswerAdvisor`, `RetrievalAugmentationAdvisor`, the memory advisors, `ToolCallingAdvisor` and
  `StructuredOutputValidationAdvisor`. For a simple before/after advisor I implement `BaseAdvisor`; for a guardrail that
  must block, I implement both interfaces and return a refusal without calling the chain. I implement streaming too,
  because a call-only advisor is skipped on `.stream()`.
---

### Definition

| Piece | Role |
| --- | --- |
| `Advisor` | `getName()` plus `getOrder()` from Spring's `Ordered` |
| `CallAdvisor` / `CallAdvisorChain` | Blocking path; `nextCall(request)` invokes the rest of the chain |
| `StreamAdvisor` / `StreamAdvisorChain` | Streaming path; `nextStream(request)` returns `Flux<ChatClientResponse>` |
| `BaseAdvisor` | Implements both from `before()` and `after()`; runs `after()` on the chunk with a finish reason |
| `ChatClientRequest` | Record of `Prompt` plus a context map; change it with `mutate()` |
| `ChatClientResponse` | `ChatResponse` plus the same context |

Built-in advisors in 2.x:

| Advisor | Purpose |
| --- | --- |
| `SimpleLoggerAdvisor` | Logs request and response at DEBUG |
| `SafeGuardAdvisor` | Blocks requests containing listed words; reply marked as a guardrail refusal (2.1) |
| `QuestionAnswerAdvisor`, `RetrievalAugmentationAdvisor` | RAG |
| `SessionAdvisors` (2.1), `MessageChatMemoryAdvisor` (deprecated in 2.1), `VectorStoreChatMemoryAdvisor` | Memory |
| `ToolCallingAdvisor` | The tool loop; auto-registered |
| `StructuredOutputValidationAdvisor` | Validates JSON output and retries |
| `ReReadingAdvisor` | Re2 prompting, from the docs' examples |

### Example

A blocking guardrail, modelled on `SafeGuardAdvisor`:

```java title="CardNumberGuardAdvisor.java"
public class CardNumberGuardAdvisor implements CallAdvisor, StreamAdvisor {

    private static final Pattern CARD = Pattern.compile("\\b(?:\\d[ -]?){13,19}\\b");

    @Override
    public String getName() {
        return "CardNumberGuardAdvisor";
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 100;
    }

    @Override
    public ChatClientResponse adviseCall(ChatClientRequest request, CallAdvisorChain chain) {
        return containsCard(request) ? refuse(request) : chain.nextCall(request);
    }

    @Override
    public Flux<ChatClientResponse> adviseStream(ChatClientRequest request, StreamAdvisorChain chain) {
        return containsCard(request) ? Flux.just(refuse(request)) : chain.nextStream(request);
    }

    private boolean containsCard(ChatClientRequest request) {
        return CARD.matcher(request.prompt().getContents()).find();
    }

    private ChatClientResponse refuse(ChatClientRequest request) {
        var refusal = GuardrailRefusal.generation("Please don't share card numbers in chat.");
        return ChatClientResponse.builder()
            .chatResponse(ChatResponse.builder().generations(List.of(refusal)).build())
            .context(request.context())
            .build();
    }
}
```

A before/after advisor with `BaseAdvisor`:

```java title="TenantTagAdvisor.java"
public class TenantTagAdvisor implements BaseAdvisor {

    @Override
    public ChatClientRequest before(ChatClientRequest request, AdvisorChain chain) {
        String tenant = (String) request.context().get("tenantId");
        return request.mutate()
            .prompt(request.prompt().augmentSystemMessage(
                    s -> s.mutate().text(s.getText() + "\nYou are answering for tenant " + tenant + ".").build()))
            .build();
    }

    @Override
    public ChatClientResponse after(ChatClientResponse response, AdvisorChain chain) {
        return response;
    }

    @Override
    public int getOrder() {
        return 0;
    }
}
```

```java title="AssistantConfig.java"
@Bean
ChatClient assistant(ChatClient.Builder builder, VectorStore vectorStore) {
    return builder
        .defaultAdvisors(
            new CardNumberGuardAdvisor(),
            QuestionAnswerAdvisor.builder(vectorStore).order(10).build(),
            new SimpleLoggerAdvisor())
        .build();
}
```

The guard runs first and stops a bad request before any retrieval. The logger has order 0 by default, so it runs before the RAG advisor and logs the request without the retrieved context; give it a higher order, such as `Ordered.LOWEST_PRECEDENCE - 1`, if you want to see the final prompt. Set `logging.level.org.springframework.ai.chat.client.advisor=DEBUG` to see its output.

### Real-life scenario

A bank's assistant logged prompts with `SimpleLoggerAdvisor` for debugging, and an audit found card numbers in the log index. The team added a guard advisor at a very high precedence, so blocked requests never reached the logger, the vector store or the model, and replaced the default logger with one that took redacting `requestToString` and `responseToString` functions. Because the guard returned `GuardrailRefusal.generation(...)`, callers of `.entity()` got a clear `GuardrailRefusalException` instead of a JSON parse error.

### Pitfalls

- **Same order values**: two advisors with equal order run in an undefined order.
- **Call-only advisors**: an advisor that implements only `CallAdvisor` is not part of the chain for `.stream()`.
- **Blocking code in streams**: `BaseAdvisor` runs `before()` on `Schedulers.boundedElastic()` by default; don't block a Netty event-loop thread in a custom `adviseStream`.
- **Ordering around tools**: an expensive advisor placed after `ToolCallingAdvisor` runs on every tool round.
- **Logging sensitive data**: `SimpleLoggerAdvisor` logs the full prompt, including retrieved documents and user PII.
