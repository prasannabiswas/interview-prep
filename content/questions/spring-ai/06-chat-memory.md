---
id: spring-ai-chat-memory
title: Users of your support bot see details from someone else's chat, and long chats forget earlier tool results. How do you design chat memory in Spring AI?
alsoAsked: How do ChatMemory, MessageWindowChatMemory and the memory advisors work in Spring AI?
followUps:
  - q: What happened to `PromptChatMemoryAdvisor`?
    a: >-
      It was removed in 2.0. It pasted the history into the system prompt as plain text; `MessageChatMemoryAdvisor`, its
      replacement with the same builder API, sends the history as real chat messages. In 2.1 that advisor and the whole
      `ChatMemory` API are deprecated for removal in 3.0 in favour of session memory.
  - q: Why didn't `JdbcChatMemoryRepository` keep the tool calls?
    a: >-
      It silently drops assistant messages with tool calls and `ToolResponseMessage`s on save, because a half-stored tool
      exchange makes a prompt every provider rejects. Since 2.0 the memory advisor also runs outside the tool loop by
      default and stores only the final user and assistant exchange. If the bot needs tool results in later turns, use
      session memory with `JdbcSessionRepository`, which stores every message type.
  - q: When is `VectorStoreChatMemoryAdvisor` the right choice?
    a: >-
      When you want to recall relevant facts from a long history instead of the last N messages, for example what the
      customer said about their address three weeks ago. It retrieves similar past messages from a vector store and adds
      them to the system prompt as text. It isn't deprecated in 2.1, but it gives up turn order, so it complements a
      window rather than replacing it.
  - q: How does session memory keep the prompt small without losing history?
    a: >-
      The session is an append-only event log. A compaction trigger such as `TurnCountTrigger(20)` decides when the view
      is too large, and a strategy such as `WindowCompactionStrategy` (last N turns) or an LLM summariser decides what
      leaves the view. Compaction appends a boundary and never deletes events, and it always cuts on a turn boundary so a
      tool call is never separated from its result.
difficulty: hard
tags: [llm, databases, security]
order: 6
answer: >-
  Models are stateless, so memory means resending history, keyed by a conversation id that I derive on the server from
  the authenticated user and chat, never from a request parameter. The leak is almost always a shared or guessable id;
  since 2.0 Spring AI has no default id and throws if you omit it. In 2.0 the classic setup is `MessageWindowChatMemory`
  (a sliding window of 20 messages by default that evicts whole turns) over a `ChatMemoryRepository` such as JDBC,
  attached with `MessageChatMemoryAdvisor`; `PromptChatMemoryAdvisor` was removed in 2.0. That setup stores only the
  final question and answer, and the JDBC repository drops tool messages, which explains the forgotten tool results. In
  2.1 that API is deprecated in favour of session memory: `SessionAdvisors` over a `SessionService`, with an
  append-only event log in JDBC that keeps tool calls, runs inside the tool loop and compacts on turn boundaries. For
  recall across a very long history I add `VectorStoreChatMemoryAdvisor`.
---

### Definition

| Piece | 2.0 (chat memory) | 2.1 (session memory) |
| --- | --- | --- |
| Store | `ChatMemoryRepository`: in-memory, JDBC, Cassandra, Neo4j, MongoDB, Redis | `SessionRepository`: `InMemorySessionRepository`, `JdbcSessionRepository` |
| Policy | `MessageWindowChatMemory` (`maxMessages`, default 20) | Compaction trigger plus strategy (window or summary) |
| Advisor | `MessageChatMemoryAdvisor` | `SessionAdvisors.builder(sessionService)`: `SessionTurnAdvisor` outside the loop, `SessionMemoryAdvisor` inside it |
| Conversation key | `ChatMemory.CONVERSATION_ID` | `MemoryAdvisor.CONVERSATION_ID` or `SessionAdvisors.session(id)`; same value |
| Tool messages | Not stored by default | Always stored |
| Starter | `spring-ai-starter-model-chat-memory-repository-jdbc` | `spring-ai-starter-model-session-jdbc` |
| Status | Deprecated in 2.1, removal planned for 3.0 | Current |

Other memory options:

| Advisor | How history reaches the model |
| --- | --- |
| `MessageChatMemoryAdvisor` | As user and assistant messages |
| `VectorStoreChatMemoryAdvisor` | Similar past messages, as text in the system prompt; not deprecated |
| `PromptChatMemoryAdvisor` | Removed in 2.0 |

### Example

```java title="SupportChatConfig.java"
@Configuration
class SupportChatConfig {

    @Bean
    ChatClient supportClient(ChatClient.Builder builder, SessionService sessionService) {
        return builder
            .defaultSystem("You are Acme's support assistant.")
            .defaultAdvisors(SessionAdvisors.builder(sessionService)
                .compaction(new TurnCountTrigger(20), WindowCompactionStrategy.builder().lastTurns(10).build())
                .build())
            .build();
    }
}
```

```java title="SupportChatController.java"
@RestController
@RequestMapping("/chats")
class SupportChatController {

    private final ChatClient supportClient;
    private final ChatRepository chats;

    SupportChatController(ChatClient supportClient, ChatRepository chats) {
        this.supportClient = supportClient;
        this.chats = chats;
    }

    @PostMapping("/{chatId}/messages")
    String send(@PathVariable UUID chatId, @RequestBody String message, @AuthenticationPrincipal Jwt jwt) {
        String userId = jwt.getSubject();
        if (!chats.isOwnedBy(chatId, userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return supportClient.prompt()
            .user(message)
            .advisors(SessionAdvisors.session(userId + ":" + chatId))
            .call()
            .content();
    }
}
```

```yaml title="application.yml"
spring:
  ai:
    session:
      repository:
        jdbc:
          initialize-schema: always
```

On 2.0, the equivalent uses the now-deprecated API:

```java title="LegacyMemoryConfig.java"
@Bean
ChatClient supportClient(ChatClient.Builder builder, JdbcChatMemoryRepository repository) {
    ChatMemory memory = MessageWindowChatMemory.builder()
        .chatMemoryRepository(repository)
        .maxMessages(30)
        .build();
    return builder.defaultAdvisors(MessageChatMemoryAdvisor.builder(memory).build()).build();
}
```

Each call then passes `.advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))`.

### Real-life scenario

A support bot used the browser's `chatId` query parameter as the conversation id, and ids were sequential. A curious user changed the number and the bot happily continued someone else's delivery-address conversation. The fix built the id from the JWT subject plus a server-issued UUID and checked ownership before every call. The same review found that order-lookup tool results disappeared after each turn, so the bot asked for order numbers again; moving to session memory in 2.1, which stores tool calls and their results, fixed that.

### Pitfalls

- **Client-supplied ids**: never trust a conversation id the browser sends without an ownership check.
- **One shared id**: early tutorials used a fixed default id, which merges every user's history. 2.x refuses a missing id for this reason.
- **Window too small**: a single tool-heavy turn can exceed `maxMessages`, and because eviction removes whole turns, the history can drop to just the system message.
- **In-memory stores in production**: `InMemoryChatMemoryRepository` and `InMemorySessionRepository` lose history on restart and aren't shared across instances.
- **Treating memory as an audit log**: memory is what the model sees; keep a separate, complete chat history if you need records.
- **Mixing stores during migration**: session memory doesn't read `SPRING_AI_CHAT_MEMORY`, so old conversations don't carry over automatically.
