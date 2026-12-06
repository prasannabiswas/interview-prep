---
id: spring-ai-prompts-and-templates
title: System prompts are hard-coded strings scattered across your services, and one breaks whenever it contains JSON. How do you manage prompts in Spring AI?
alsoAsked: How do Prompt, messages and PromptTemplate work in Spring AI?
followUps:
  - q: Why does a prompt with a JSON example fail to render?
    a: >-
      The default `StTemplateRenderer` treats `{` and `}` as variable delimiters, so `{"id": 1}` looks like a broken
      variable. Either switch the delimiters with `StTemplateRenderer.builder().startDelimiterToken('<')
      .endDelimiterToken('>').build()`, or use `NoOpTemplateRenderer` for text that needs no substitution.
  - q: Does the template renderer you set on `ChatClient` also apply to `QuestionAnswerAdvisor`'s template?
    a: >-
      No. `.templateRenderer()` on the `ChatClient` applies only to the user and system text in that chain. Advisors such
      as `QuestionAnswerAdvisor` and `VectorStoreChatMemoryAdvisor` take their own `PromptTemplate` through
      `.promptTemplate()`, and that template must keep the placeholders the advisor fills, for example `query` and
      `question_answer_context`.
  - q: Where should user input go, the system message or the user message?
    a: >-
      In the user message, passed as a template parameter. The system message holds your fixed rules, and keeping the
      two apart makes it harder for user text to pose as instructions. It also keeps the system prefix stable, which
      helps provider prompt caching.
difficulty: easy
tags: [prompting, spring]
order: 3
answer: >-
  A `Prompt` is a list of `Message`s plus optional `ChatOptions`, and each message has a role from `MessageType`:
  `SYSTEM` for rules, `USER` for input, `ASSISTANT` for model replies and `TOOL` for tool results. I keep prompts as
  `.st` files under `src/main/resources/prompts`, inject them as `Resource`s and pass them to `ChatClient` with
  `.system(resource)` or `.defaultSystem(resource)`, filling variables with `.param()`. Under the hood `PromptTemplate`
  renders them with `StTemplateRenderer`, a StringTemplate engine that uses `{name}` placeholders. When the prompt itself
  contains JSON I switch the delimiters to `<` and `>` or use `NoOpTemplateRenderer`. Files mean prompts are reviewed in
  pull requests, diffed and versioned like code, and the same file can be loaded in tests.
---

### Definition

| Concept | Spring AI type | Notes |
| --- | --- | --- |
| Request to the model | `Prompt` | `List<Message>` plus optional `ChatOptions` |
| Rules and persona | `SystemMessage`, `SystemPromptTemplate` | Usually one per prompt |
| Input | `UserMessage` | Can carry `Media` for images and audio |
| Model reply | `AssistantMessage` | Text, tool calls and, in 2.1, ordered message parts |
| Tool result | `ToolResponseMessage` | Role `TOOL` |
| Template | `PromptTemplate` | `render(Map)`, `createMessage(Map)`, `create(Map)` |
| Renderer | `StTemplateRenderer` (default), `NoOpTemplateRenderer` | Delimiters are configurable |

### Example

```text title="src/main/resources/prompts/refund-system.st"
You are a refund assistant for {company}.
Only use the order data provided. Never promise a refund above {limit} EUR.
Answer in {language}.
```

```java title="RefundAssistant.java"
@Service
public class RefundAssistant {

    private final ChatClient chatClient;
    private final Resource systemPrompt;

    public RefundAssistant(ChatClient.Builder builder,
            @Value("classpath:/prompts/refund-system.st") Resource systemPrompt) {
        this.chatClient = builder.build();
        this.systemPrompt = systemPrompt;
    }

    public String reply(String customerMessage, Locale locale) {
        return chatClient.prompt()
            .system(s -> s.text(systemPrompt)
                .param("company", "Acme Parcels")
                .param("limit", 200)
                .param("language", locale.getDisplayLanguage(Locale.ENGLISH)))
            .user(customerMessage)
            .call()
            .content();
    }
}
```

When a template must contain JSON, change the delimiters:

```java title="JsonExamplePrompt.java"
PromptTemplate template = PromptTemplate.builder()
    .renderer(StTemplateRenderer.builder().startDelimiterToken('<').endDelimiterToken('>').build())
    .template("""
        Extract the order as JSON shaped like {"orderId": "...", "items": []}.
        Text: <text>
        """)
    .build();

String rendered = template.render(Map.of("text", emailBody));
```

Without `ChatClient`, the same pieces build a `Prompt` for `ChatModel`:

```java title="ManualPrompt.java"
Message system = new SystemPromptTemplate(systemPrompt)
    .createMessage(Map.of("company", "Acme Parcels", "limit", 200, "language", "English"));
Prompt prompt = new Prompt(List.of(system, new UserMessage(customerMessage)));
ChatResponse response = chatModel.call(prompt);
```

### Real-life scenario

A team's extraction prompt included a JSON example and failed to render with a template error after a refactor. The prompt had been a Java string glued together with `String.format`, and the rewrite moved it into `PromptTemplate`, which read the braces as variables. Moving the prompt to a `.st` file with `<` and `>` delimiters fixed it. Having every prompt in `resources/prompts` also meant the security reviewer could read all of them in one place.

### Pitfalls

- **Concatenating user text into the system prompt**: it mixes untrusted input with your rules. Pass it as the user message.
- **Braces in templates**: JSON, code samples and LaTeX in a template need other delimiters or `NoOpTemplateRenderer`.
- **Missing parameters**: `StTemplateRenderer` defaults to `ValidationMode.THROW`, so a placeholder with no value throws `IllegalStateException` instead of rendering a blank. Test every template.
- **Untracked prompt changes**: a one-word edit can change behaviour. Keep prompts in files and run your evaluation set when they change.
