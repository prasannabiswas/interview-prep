---
id: spring-ai-what-is-spring-ai
title: Your team is starting its first LLM feature in a Spring Boot service. Why pick Spring AI over the provider's own SDK or LangChain4j?
alsoAsked: What is Spring AI and why would you use it?
followUps:
  - q: When would you skip Spring AI and call the provider SDK directly?
    a: >-
      When you use one provider, need a brand-new API feature on day one, and have no RAG, tools or memory to wire up.
      The SDK exposes every parameter as soon as the provider ships it, while a portable abstraction lags a little and
      only covers what most providers share. Spring AI still lets you reach provider-specific settings through classes
      such as `OpenAiChatOptions`, so the gap is usually small.
  - q: How does Spring AI choose which provider to auto-configure when two starters are on the classpath?
    a: >-
      Each starter's auto-configuration is on by default. Properties such as `spring.ai.model.chat=openai` or
      `spring.ai.model.embedding=ollama` select the active provider for that model type, and `none` switches the type
      off. If you need both chat models at once, inject `OpenAiChatModel` and `AnthropicChatModel` directly and build a
      `ChatClient` for each.
  - q: Which Spring AI version would you start a new project on today, and what does it need?
    a: >-
      The current GA line is 2.1 (2.1.0 reached Maven Central in November 2026). The 2.x line targets Spring Boot 4 and
      Spring Framework 7, uses Jackson 3, and is annotated with JSpecify nullness. Import `spring-ai-bom` so all
      Spring AI modules share one version.
difficulty: easy
tags: [spring, llm, architecture]
order: 1
answer: >-
  Spring AI is the Spring project for AI features. It gives you portable interfaces such as `ChatModel`, `ChatClient`,
  `EmbeddingModel` and `VectorStore`, and Boot starters such as `spring-ai-starter-model-openai` that auto-configure them
  from `application.yml`. The real value is everything around the model call: advisors for RAG, memory and guardrails,
  tool calling, structured output into records, an ETL pipeline for ingestion, MCP support, Micrometer observations and
  test utilities, all done the Spring way with beans and properties. Switching from OpenAI to Anthropic or Ollama is then
  mostly a dependency and a property change. I'd call the provider SDK directly only for a single-provider prototype that
  needs a feature the abstraction doesn't cover yet. LangChain4j is a good library too and isn't tied to Spring, but in a
  Spring Boot shop Spring AI fits the existing configuration, observability and testing setup with less glue.
---

### Definition

Spring AI gives Spring applications one programming model for generative AI, across many providers.

| Layer | What Spring AI gives you |
| --- | --- |
| Models | `ChatModel`, `EmbeddingModel`, `ImageModel`, `TranscriptionModel`, `TextToSpeechModel`, moderation |
| Client API | `ChatClient`: a fluent API with defaults, advisors, tools and `.entity()` |
| Data | `VectorStore` with a portable filter language, an ETL pipeline (`DocumentReader`, `DocumentTransformer`, `DocumentWriter`) |
| Patterns | Advisors for RAG, memory, guardrails and structured-output validation; tool calling; MCP clients and servers |
| Operations | Boot starters, `spring.ai.*` properties, Micrometer metrics and traces, Testcontainers service connections |

Core providers in 2.x include OpenAI, Anthropic, Amazon Bedrock, Google GenAI, Mistral AI, DeepSeek and Ollama.

| Option | Strength | Weakness |
| --- | --- | --- |
| Provider SDK | Every new feature, immediately | Lock-in; you build retries, RAG, memory, tools and metrics yourself |
| LangChain4j | Mature Java library, works with any framework | A second programming model next to Spring's |
| Spring AI | Auto-configuration, advisors, observability, Spring testing | Provider-specific features can lag the SDK |

### Example

```xml title="pom.xml"
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.springframework.ai</groupId>
      <artifactId>spring-ai-bom</artifactId>
      <version>2.1.0</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>

<dependencies>
  <dependency>
    <groupId>org.springframework.ai</groupId>
    <artifactId>spring-ai-starter-model-openai</artifactId>
  </dependency>
</dependencies>
```

```yaml title="application.yml"
spring:
  ai:
    openai:
      api-key: ${OPENAI_API_KEY}
      chat:
        model: gpt-5-mini
```

```java title="TicketSummaryService.java"
@Service
public class TicketSummaryService {

    private final ChatClient chatClient;

    public TicketSummaryService(ChatClient.Builder builder) {
        this.chatClient = builder
            .defaultSystem("You summarise support tickets in three bullet points.")
            .build();
    }

    public String summarise(String ticketText) {
        return chatClient.prompt().user(ticketText).call().content();
    }
}
```

Moving to Anthropic means swapping the starter for `spring-ai-starter-model-anthropic` and setting `spring.ai.anthropic.chat.model: claude-sonnet-5-5`. The service doesn't change.

### Real-life scenario

A logistics company built its first summariser on the OpenAI SDK. Six months later it needed RAG over policy PDFs, a cheaper model for classification, and token metrics in Grafana. Rewriting on Spring AI replaced the hand-rolled retry, prompt and JSON-parsing code with a `ChatClient`, a `QuestionAnswerAdvisor` and the `gen_ai.client.token.usage` metric that Micrometer already exported. Trying Ollama for an on-premises customer then took a profile with a different starter and one property.

### Pitfalls

- **Expecting identical behaviour across providers**: the API is portable, but models differ in quality, context size and which options they accept. Re-run your evaluations after a switch.
- **Mixing versions**: always import `spring-ai-bom`; mixing 1.x and 2.x modules fails at runtime.
- **Following old tutorials**: artifact ids and property names changed before 1.0 GA and again in 2.0, so many blog posts no longer compile.
- **Building on `ChatModel` everywhere**: most application code should use `ChatClient`, which brings advisors, tools and structured output.
