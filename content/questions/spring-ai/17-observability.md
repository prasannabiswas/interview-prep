---
id: spring-ai-observability
title: Finance asks which feature burns the most tokens, and security asks whether prompts end up in your logs. How do you observe a Spring AI application?
alsoAsked: What metrics and traces does Spring AI produce, and how do you log prompts safely?
followUps:
  - q: How do you break token usage down by feature when every feature uses the same model?
    a: >-
      The token metric is tagged with the model, operation and provider, not your feature. Either use a separate
      `ChatClient` bean per feature with its own observation convention or low-cardinality key, or record your own
      Micrometer counter from `chatResponse().getMetadata().getUsage()` tagged with the feature name. Keep tags
      low-cardinality: feature names yes, user ids no.
  - q: Why do tool-call spans sometimes appear disconnected from the chat span?
    a: >-
      The docs note that tool calling is imperative and blocking, which can leave the `ChatClient` span and the tool
      spans unconnected, with the first one incomplete. OpenAI streaming calls also record the HTTP span without the chat
      span as parent, because the SDK's async streaming path hops threads. Know these gaps before you build alerts on
      span relationships.
  - q: What does `include-error-logging` add?
    a: >-
      `spring.ai.chat.observations.include-error-logging=true` logs errors raised during chat model observations, which
      helps when a provider error is swallowed higher up. It is off by default like the other content-logging switches.
difficulty: medium
tags: [monitoring, security]
order: 17
answer: >-
  Spring AI instruments its main components with Micrometer observations, so with Actuator and a tracing bridge I get
  metrics and traces without extra code. `ChatClient` calls produce `spring.ai.chat.client` observations, each advisor a
  `spring.ai.advisor` observation, model calls `gen_ai.client.operation` spans following the OpenTelemetry GenAI
  conventions, tools `spring.ai.tool`, and vector stores `db.vector.client.operation`. Token usage comes as the
  `gen_ai.client.token.usage` metric, tagged by model and by input or output token type, which I chart per model and
  combine with prices for cost dashboards. Prompt, completion, tool argument and vector search content is not exported
  by default: switches such as `spring.ai.chat.observations.log-prompt` and `spring.ai.tools.observations.include-content`
  are off. I keep them off in production, or turn them on only where logs are protected and redacted. I also avoid
  `SimpleLoggerAdvisor` in production unless I give it redacting functions.
---

### Definition

| Component | Observation | Useful keys |
| --- | --- | --- |
| `ChatClient` | `spring.ai.chat.client` | `spring.ai.chat.client.stream`; high-cardinality: advisors, conversation id, tool names |
| Advisor | `spring.ai.advisor` | `spring.ai.advisor.name`, `spring.ai.advisor.order` |
| Chat model | `gen_ai.client.operation` | `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, finish reasons |
| Tool | `spring.ai.tool` (span `execute_tool <name>` since 2.0) | `spring.ai.tool.definition.name`, `spring.ai.tool.call.id` |
| Embedding, image, speech, transcription | `gen_ai.client.operation` | Model, dimensions or format |
| Vector store | `db.vector.client.operation` | `db.operation.name`, `db.system`, `db.vector.query.top_k`, filter |
| Tokens (metric) | `gen_ai.client.token.usage` | Input and output token counts per call |

Content switches, all `false` by default:

| Property | Exports |
| --- | --- |
| `spring.ai.chat.client.observations.log-prompt` / `log-completion` | `ChatClient` prompt and completion |
| `spring.ai.chat.observations.log-prompt` / `log-completion` | Model-level prompt and completion |
| `spring.ai.tools.observations.include-content` | Tool arguments and results as span attributes |
| `spring.ai.vectorstore.observations.log-query-response` | Retrieved documents |
| `spring.ai.image.observations.log-prompt` | Image prompts |

### Example

```yaml title="application.yml"
management:
  endpoints:
    web:
      exposure:
        include: health,metrics,prometheus
  tracing:
    sampling:
      probability: 0.2

spring:
  ai:
    chat:
      observations:
        log-prompt: false
        log-completion: false
    tools:
      observations:
        include-content: false
```

```text title="Prometheus queries"
sum by (gen_ai_request_model, gen_ai_token_type) (rate(gen_ai_client_token_usage_total[1h]))

histogram_quantile(0.95, sum by (le, gen_ai_request_model) (rate(gen_ai_client_operation_seconds_bucket[5m])))
```

Exact Prometheus names depend on your registry's naming convention; check `/actuator/metrics` for the real ones.

Per-feature cost with your own low-cardinality tag:

```java title="TokenMeter.java"
@Component
public class TokenMeter {

    private final MeterRegistry registry;

    public TokenMeter(MeterRegistry registry) {
        this.registry = registry;
    }

    public void record(String feature, ChatResponse response) {
        Usage usage = response.getMetadata().getUsage();
        registry.counter("app.llm.tokens", "feature", feature, "type", "input").increment(usage.getPromptTokens());
        registry.counter("app.llm.tokens", "feature", feature, "type", "output").increment(usage.getCompletionTokens());
    }
}
```

### Real-life scenario

During an incident a developer set `spring.ai.chat.observations.log-prompt=true` in production to debug bad answers and forgot to revert it. Three weeks later a log review found customers' addresses and order notes in the central log index, with a long retention period. The team purged the index, made the content switches part of a startup check that fails if they're enabled in the `prod` profile, and moved prompt debugging to a staging environment with synthetic data. Token dashboards built on `gen_ai.client.token.usage` stayed, because they carry counts, not content.

### Pitfalls

- **Missing `ChatClient` spans**: clients built with `ChatClient.create(model)` use a no-op registry; build them from the auto-configured builder or pass the registry.
- **High-cardinality tags**: conversation ids and user ids belong in traces, not metric tags.
- **Content in spans**: tool arguments often contain personal data; `include-content` exports them to your tracing backend.
- **Cumulative usage**: in 2.x the tool loop and structured-output retries accumulate usage across rounds, so a single response's usage can cover several model calls.
- **Cache tokens**: since 2.0.3, Anthropic and Bedrock prompt-token counts include cache reads and writes; read the cache fields separately if you price them differently.
