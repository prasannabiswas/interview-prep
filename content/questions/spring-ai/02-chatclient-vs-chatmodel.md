---
id: spring-ai-chatclient-vs-chatmodel
title: Your app answers questions on OpenAI and summarises on a cheaper Anthropic model, and finance wants token counts per call. How do `ChatClient` and `ChatModel` fit?
alsoAsked: What is the difference between ChatClient and ChatModel in Spring AI?
followUps:
  - q: Why does `ChatClient.create(chatModel)` in a `@Bean` method lose your traces?
    a: >-
      `ChatClient.create` and `ChatClient.builder(chatModel)` use `ObservationRegistry.NOOP`, so no `spring.ai.chat.client`
      or advisor observations are recorded, and your `ChatClientBuilderCustomizer` beans are skipped. Inject the
      auto-configured `ChatClient.Builder`, or pass the registry and run the builder through `ChatClientBuilderConfigurer`
      as the docs show for multi-model setups.
  - q: Does `.call()` send the request?
    a: >-
      No. `call()` and `stream()` only choose blocking or streaming. The request goes out when you call a terminal method
      such as `content()`, `chatResponse()`, `entity()` or `responseEntity()`, or when you subscribe to the `Flux` from
      `stream()`.
  - q: How do options merge between the model defaults and a single request?
    a: >-
      With `ChatClient`, `.options(...)` takes a builder, and only the fields you set override the model's defaults. With
      `ChatModel.call(Prompt)` nothing merges: if the prompt carries options they must be a complete instance of the
      provider's type, and if it carries none the model's defaults are used. This split arrived with immutable options in
      2.0.
difficulty: medium
tags: [spring, llm]
order: 2
answer: >-
  `ChatModel` is the low-level, provider-specific interface: you pass a `Prompt` and get a `ChatResponse`, and since 2.0
  it doesn't run tool calls for you. `ChatClient` is the fluent API on top that most code should use: it holds defaults
  such as the system prompt and options, runs the advisor chain for memory, RAG and tool calling, and maps output to
  `String`, `ChatResponse` or an entity. `call()` returns a single response and `stream()` returns a `Flux`, and the
  request is sent only at the terminal method such as `content()`. Token usage lives in
  `chatResponse().getMetadata().getUsage()`, so I call `chatResponse()` or `responseEntity()` when I need it. For two
  providers I inject `OpenAiChatModel` and `AnthropicChatModel`, build a `ChatClient` bean for each through
  `ChatClientBuilderConfigurer` so observability and customizers still apply, mark one `@Primary`, and pick by
  `@Qualifier`.
---

### Definition

| | `ChatModel` | `ChatClient` |
| --- | --- | --- |
| Level | Provider implementation (`OpenAiChatModel`, `AnthropicChatModel`, …) | Fluent client over any `ChatModel` |
| Input | `Prompt` (messages plus a complete `ChatOptions`) | `.system()`, `.user()`, `.messages()`, `.options(builder)` |
| Output | `ChatResponse`, or `Flux<ChatResponse>` from `stream()` | `content()`, `chatResponse()`, `chatClientResponse()`, `entity()`, `responseEntity()` |
| Tools | Returns the raw tool-call request (2.0+) | `ToolCallingAdvisor` is auto-registered and runs the loop |
| Advisors | None | Memory, RAG, logging, guardrails, validation |
| Defaults | Model options from properties | `defaultSystem`, `defaultOptions`, `defaultTools`, `defaultAdvisors` |

What a `ChatResponse` carries:

| Accessor | Contents |
| --- | --- |
| `getResult().getOutput().getText()` | The answer text |
| `getMetadata().getUsage()` | `getPromptTokens()`, `getCompletionTokens()`, `getTotalTokens()`, cache read and write tokens |
| `getMetadata().getModel()`, `getId()` | Model that answered, response id |
| `getMetadata().getRateLimit()` | Remaining requests and tokens, where the provider sends them |
| `getResult().getMetadata().getFinishReason()` | Raw reason such as `stop` or `length`; 2.1 adds `getFinishReasonCategory()` |

### Example

```java title="ChatClientConfig.java"
@Configuration
class ChatClientConfig {

    @Bean
    @Primary
    ChatClient answerClient(OpenAiChatModel model, ChatClientBuilderConfigurer configurer,
            ObjectProvider<ObservationRegistry> registry) {
        return configurer.configure(ChatClient.builder(model, registry.getIfUnique(() -> ObservationRegistry.NOOP), null, null))
            .defaultSystem("You answer questions about customer orders. Be brief.")
            .build();
    }

    @Bean
    ChatClient summaryClient(AnthropicChatModel model, ChatClientBuilderConfigurer configurer,
            ObjectProvider<ObservationRegistry> registry) {
        return configurer.configure(ChatClient.builder(model, registry.getIfUnique(() -> ObservationRegistry.NOOP), null, null))
            .defaultSystem("Summarise the text in at most five sentences.")
            .defaultOptions(AnthropicChatOptions.builder().model("claude-haiku-5-5").maxTokens(600))
            .build();
    }
}
```

```java title="SummaryService.java"
@Service
public class SummaryService {

    private static final Logger log = LoggerFactory.getLogger(SummaryService.class);

    private final ChatClient summaryClient;

    public SummaryService(@Qualifier("summaryClient") ChatClient summaryClient) {
        this.summaryClient = summaryClient;
    }

    public String summarise(String text) {
        ChatResponse response = summaryClient.prompt().user(text).call().chatResponse();
        Usage usage = response.getMetadata().getUsage();
        log.info("summary model={} in={} out={}", response.getMetadata().getModel(),
                usage.getPromptTokens(), usage.getCompletionTokens());
        return response.getResult().getOutput().getText();
    }
}
```

The same request with `ChatModel` directly needs a complete options object and gets no advisors:

```java title="RawCall.java"
ChatResponse response = anthropicChatModel.call(new Prompt(
        List.of(new SystemMessage("Summarise in five sentences."), new UserMessage(text)),
        AnthropicChatOptions.builder().model("claude-haiku-5-5").maxTokens(600).build()));
```

### Real-life scenario

A team built two clients with `ChatClient.create(model)` inside `@Bean` methods. Everything worked, but the Grafana dashboard showed model latency and no `spring.ai.chat.client` spans, and their PII-redacting `ChatClientBuilderCustomizer` never ran for the summariser. Rebuilding both clients through `ChatClientBuilderConfigurer` with the real `ObservationRegistry` brought the spans and the customizer back without other code changes.

### Pitfalls

- **Logging tokens from `content()`**: it returns only text. Use `chatResponse()`, or `responseEntity()` when you also need an entity.
- **Expecting tools to run on `ChatModel.call()`**: since 2.0 the model returns the tool-call request; use `ChatClient` or drive `ToolCallingManager` yourself.
- **Two `ChatModel` beans and an injected `ChatClient.Builder`**: the auto-configured builder can't choose between them. Build your clients explicitly and mark one `@Primary`.
- **Passing built options to `ChatClient`**: in 2.x `.options()` and `.defaultOptions()` take a builder such as `OpenAiChatOptions.builder().temperature(0.2)`.
- **Streaming usage**: on a stream, usage often arrives only in the last chunk, and some providers need a flag (for OpenAI, `stream-usage`) to send it.
