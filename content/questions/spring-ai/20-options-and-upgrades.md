---
id: spring-ai-options-and-upgrades
title: You must move a Spring AI 1.0 app to the current release and let some requests use another model with other settings. What changes, and how do per-request options work?
alsoAsked: What changed between Spring AI 1.0, 1.1, 2.0 and 2.1, and how do ChatOptions work?
followUps:
  - q: Your 1.x code called `chatModel.call(prompt)` with tools and relied on them running. What happens after upgrading to 2.x?
    a: >-
      The tools no longer run. Spring AI 2.0 removed the tool loop from every `ChatModel`, so `call()` returns the
      model's raw tool-call request. Switch to `ChatClient`, which auto-registers `ToolCallingAdvisor`, or drive the loop
      with `ToolCallingManager`. The `internalToolExecutionEnabled` option is gone too.
  - q: Which property names changed in 2.0?
    a: >-
      The `.options` segment was removed, so `spring.ai.openai.chat.options.model` became `spring.ai.openai.chat.model`
      and `spring.ai.openai.embedding.options.model` became `spring.ai.openai.embedding.model`; the old keys remain as
      deprecated aliases for now. Defaults moved into the options classes, and builder methods such as `N()` became
      `n()`.
  - q: Why does setting `temperature` on an Anthropic model log a warning after upgrading to 2.1?
    a: >-
      2.1 moved the Anthropic module to Java SDK 3.x and a newer API version, and it discards `temperature`, `topP` and
      `topK` from defaults and request options with a WARN log. Remove those settings, including
      `spring.ai.anthropic.chat.temperature`, and steer the model through the prompt and other options instead.
  - q: How do you switch a request to another provider entirely, not just another model?
    a: >-
      Options can't change the provider, because each `ChatClient` wraps one `ChatModel`. Define one `ChatClient` bean per
      provider, inject them by qualifier or into a map, and pick one per request from a routing key such as the tenant's
      plan. Use the portable `ChatOptions.builder()` for settings shared across providers and the provider's own builder
      only on that provider's client.
difficulty: hard
tags: [upgrades, spring, llm]
order: 20
answer: >-
  Per-request settings go through `.options(...)` on the `ChatClient` request, which since 2.0 takes a builder such as
  `OpenAiChatOptions.builder().model("gpt-5").maxCompletionTokens(400)`; only the fields I set override the
  client's and model's defaults. The portable `ChatOptions` covers model, temperature, max tokens, top-p, top-k,
  penalties and stop sequences, and provider builders add the rest. A different provider means a different `ChatClient`
  bean, picked per request. The upgrade from 1.0 is mostly about 2.0, which targets Spring Boot 4, Framework 7 and
  Jackson 3: the tool loop moved from each `ChatModel` into the auto-registered `ToolCallingAdvisor`, `FunctionCallback`
  became `ToolCallback`, options became immutable builders, the `.options` segment left property names,
  `PromptChatMemoryAdvisor` was removed, conversation ids became mandatory, and the MCP annotations moved into Spring
  AI. The current 2.1 release then deprecates `ChatMemory` in favour of session memory and adds tool call confirmation,
  ordered message parts and finish-reason categories. I'd upgrade one minor line at a time with the upgrade notes and
  the OpenRewrite recipes, and re-run the evaluation set after each step.
---

### Definition

Per-request options:

| Where | Type | Merge behaviour |
| --- | --- | --- |
| Properties (`spring.ai.openai.chat.model`, …) | Model defaults | Base layer |
| `ChatClient.Builder.defaultOptions(builder)` | Client defaults | Partial; overrides the model's defaults |
| `.options(builder)` on a request | Request options | Partial; overrides client defaults |
| `ChatModel.call(new Prompt(msgs, options))` | Complete options | No merging; replaces the model's defaults entirely |

What changed, release by release:

| Release | Highlights |
| --- | --- |
| 1.0 GA (May 2025) | Starters renamed to `spring-ai-starter-model-*`, `spring-ai-starter-vector-store-*`, `spring-ai-starter-mcp-*`; `spring.ai.model.chat=<provider\|none>`; `CallAroundAdvisor` → `CallAdvisor`, `AdvisedRequest` → `ChatClientRequest`; `MessageWindowChatMemory` over `ChatMemoryRepository`; `ChatMemory.CONVERSATION_ID` |
| 1.1 (Nov 2025) | MCP annotations `@McpTool`, `@McpResource`, `@McpPrompt`; Streamable HTTP; Anthropic prompt caching strategies; recursive advisors; reasoning content; `TextToSpeechModel` |
| 2.0 (Jun 2026) | Spring Boot 4, Framework 7, Jackson 3, JSpecify; tool loop in `ToolCallingAdvisor`; `FunctionCallback` and `toolNames()` removed; immutable options with `mutate()`; `.options` dropped from property keys; OpenAI and Anthropic modules on the official SDKs, Azure OpenAI module removed; `PromptChatMemoryAdvisor` removed, conversation id required; MCP SDK 2.0, annotations moved into Spring AI, SSE deprecated; `spring-ai-advisors-vector-store` → `spring-ai-vector-store-advisor` |
| 2.0.1 – 2.0.3 | Tool call limits (40 per tool, 150 total); tool resolution fallback off by default; OpenAI tool `strict` off by default; `SemanticCacheAdvisor` needs a scope resolver; Anthropic and Bedrock prompt tokens include cache tokens |
| 2.1 (Nov 2026) | Session memory, with `ChatMemory` and `MessageChatMemoryAdvisor` deprecated for removal in 3.0; tool call confirmation; ordered `MessagePart`s with `ReasoningPart`; finish-reason categories and `ContentFilteredException`; `DecisionModel` API; Anthropic SDK 3.x without sampling options; chunk overlap in `TokenTextSplitter` |

### Example

Per-request options on top of client defaults:

```java title="TieredAnswers.java"
@Service
public class TieredAnswers {

    private final ChatClient openAi;

    public TieredAnswers(@Qualifier("openAiClient") ChatClient openAi) {
        this.openAi = openAi;
    }

    public String answer(String question, Plan plan) {
        var options = plan == Plan.ENTERPRISE
            ? OpenAiChatOptions.builder().model("gpt-5").reasoningEffort("medium").maxCompletionTokens(2000)
            : OpenAiChatOptions.builder().model("gpt-5-mini").reasoningEffort("low").maxCompletionTokens(600);

        return openAi.prompt().user(question).options(options).call().content();
    }
}
```

Routing to another provider:

```java title="ProviderRouter.java"
@Service
public class ProviderRouter {

    private final Map<String, ChatClient> clients;

    public ProviderRouter(@Qualifier("openAiClient") ChatClient openAi,
            @Qualifier("anthropicClient") ChatClient anthropic) {
        this.clients = Map.of("openai", openAi, "anthropic", anthropic);
    }

    public String ask(String provider, String question) {
        return clients.getOrDefault(provider, clients.get("openai")).prompt().user(question).call().content();
    }
}
```

Typical 1.x → 2.x code changes:

```java title="Before (1.x)"
ChatClient client = ChatClient.builder(chatModel)
    .defaultAdvisors(PromptChatMemoryAdvisor.builder(memory).build())
    .defaultToolNames("currentWeather")
    .build();

String reply = client.prompt(question)
    .options(OpenAiChatOptions.builder().temperature(0.2).build())
    .call().content();
```

```java title="After (2.1)"
ChatClient client = ChatClient.builder(chatModel)
    .defaultAdvisors(SessionAdvisors.builder(sessionService).build())
    .defaultTools(weatherTools)
    .build();

String reply = client.prompt(question)
    .options(OpenAiChatOptions.builder().temperature(0.2))
    .advisors(SessionAdvisors.session(userId + ":" + chatId))
    .call().content();
```

```yaml title="application.yml (property rename)"
spring:
  ai:
    openai:
      chat:
        model: gpt-5-mini
```

In 1.x the same setting was `spring.ai.openai.chat.options.model`. In the 1.x code, the memory advisor silently fell back to the shared `"default"` conversation id, and `defaultToolNames` resolved a `Function` bean by name; 2.0 removed both behaviours.

### Real-life scenario

A team upgraded a 1.0 service straight to 2.0 by bumping the BOM. It compiled after fixing the options builders, but in staging the assistant stopped answering weather questions and returned empty replies: a background job called `chatModel.call()` with tools and relied on the old internal loop. They moved that job to `ChatClient`, ran the OpenRewrite recipes for the MCP package moves, and replaced the shared `"default"` conversation id that 2.0 no longer allowed. On 2.1 they planned the session-memory migration as a separate step, because the session tables are new and old `SPRING_AI_CHAT_MEMORY` conversations aren't read by the new store.

### Pitfalls

- **Skipping minor versions blindly**: each line has breaking changes; read the upgrade notes for every step.
- **Provider builders on the wrong client**: `OpenAiChatOptions` belong on an OpenAI-backed client; use `ChatOptions.builder()` in provider-agnostic code.
- **`max-tokens` on reasoning models**: OpenAI reasoning models need `max-completion-tokens`; the two are mutually exclusive.
- **Silent behaviour changes**: default `maxTokens` for Anthropic went from 500 to 4,096 in 2.0, and 2.0.3 changed how prompt tokens are counted for Anthropic and Bedrock; dashboards shift without code changes.
- **Deprecated aliases forever**: old `.options` property keys still work for now, but they'll be removed; migrate them during the upgrade.
