---
id: spring-ai-streaming
title: Your chat UI waits 12 seconds for a complete answer. How do you stream tokens to the browser with Spring AI, and what changes when you add tools or structured output?
alsoAsked: How do you stream an LLM response over SSE with Spring AI?
followUps:
  - q: Can you stream from a Spring MVC (servlet) application?
    a: >-
      Yes. A `@RestController` method can return `Flux<String>` or `Flux<ServerSentEvent<String>>` with
      `produces = MediaType.TEXT_EVENT_STREAM_VALUE`, and Spring MVC writes it as an async response. The Spring AI docs
      note that streaming relies on the reactive stack, so add `spring-boot-starter-webflux` next to the web starter.
  - q: What happens to the model call when the user closes the tab?
    a: >-
      The server notices the broken connection and cancels the subscription, and the cancel travels up the `Flux` to the
      model client, which stops reading the provider's stream. You usually still pay for tokens the provider generated
      before it noticed, and anything that runs only at completion, such as a memory advisor storing the reply, may not
      run. Use `doOnCancel` to log or clean up.
  - q: How do you send token usage or retrieved sources to the browser along with the text?
    a: >-
      Stream `chatResponse()` instead of `content()`. Map text deltas to `message` events, and when a chunk has usage or a
      finish reason, emit a final `usage` or `done` event. For RAG sources, `chatClientResponse()` exposes the advisor
      context, so you can send a `sources` event before or after the text.
difficulty: medium
tags: [networking, performance, spring]
order: 15
answer: >-
  I swap `.call().content()` for `.stream().content()`, which returns a `Flux<String>` of text deltas, and return it
  from a controller with `produces = text/event-stream`, or wrap each chunk in a `ServerSentEvent` so I can add event
  types such as `done` and `error`. That works in WebFlux and in Spring MVC, which supports reactive return types. The
  browser reads it with `EventSource` for GET or `fetch` with a stream reader for POST. First tokens arrive in a few
  hundred milliseconds, so perceived latency drops even though the total time is the same. Tools work with streaming
  because the auto-registered `ToolCallingAdvisor` supports `.stream()`: the user sees nothing while a tool runs, so I
  emit a status event or, in 2.1, forward the partial tool-call chunks. Structured output doesn't stream: `.entity()` and
  `validateSchema()` are call-only, so I either stream plain text and extract later, or collect the stream and run a
  `BeanOutputConverter` on the joined text. I also handle cancellation, timeouts behind proxies, and errors mid-stream.
---

### Definition

| API | Returns | Notes |
| --- | --- | --- |
| `.stream().content()` | `Flux<String>` | Text deltas only |
| `.stream().chatResponse()` | `Flux<ChatResponse>` | Metadata per chunk; usage and finish reason usually in the last one |
| `.stream().chatClientResponse()` | `Flux<ChatClientResponse>` | Adds the advisor context, such as retrieved documents |
| `ChatModel.stream(Prompt)` | `Flux<ChatResponse>` | Low level; no advisors and no tool loop |

| Concern | Streaming behaviour |
| --- | --- |
| Tools | Supported through `ToolCallingAdvisor`; 2.1 passes partial tool-call chunks through for UIs |
| Structured output | `.entity()` is call-only; collect, then convert |
| Advisors | Must implement `StreamAdvisor`; `BaseAdvisor` runs `after()` on the chunk with the finish reason |
| Memory | Stored when the stream completes; cancelled streams may not be stored |

### Example

```java title="ChatStreamController.java"
@RestController
@RequestMapping("/api/chat")
class ChatStreamController {

    private static final Logger log = LoggerFactory.getLogger(ChatStreamController.class);

    private final ChatClient chatClient;

    ChatStreamController(ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<ServerSentEvent<String>> stream(@RequestBody ChatRequest request, Principal principal) {
        String sessionId = principal.getName() + ":" + request.chatId();
        return chatClient.prompt()
            .user(request.message())
            .advisors(SessionAdvisors.session(sessionId))
            .stream()
            .content()
            .map(token -> ServerSentEvent.builder(token).event("message").build())
            .concatWith(Mono.just(ServerSentEvent.builder("").event("done").build()))
            .timeout(Duration.ofSeconds(90))
            .onErrorResume(e -> Mono.just(ServerSentEvent.builder("Something went wrong").event("error").build()))
            .doOnCancel(() -> log.info("client cancelled stream for {}", sessionId));
    }
}

record ChatRequest(String chatId, String message) {}
```

```javascript title="chat.js"
const res = await fetch("/api/chat/stream", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ chatId, message }),
});
const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
for (;;) {
  const { value, done } = await reader.read();
  if (done) break;
  appendSseChunk(value);
}
```

Streaming text and then converting to a record:

```java title="StreamThenConvert.java"
var converter = new BeanOutputConverter<>(TripPlan.class);

Mono<TripPlan> plan = chatClient.prompt()
    .user(u -> u.text("Plan a 3-day trip to {city}.\n{format}")
        .param("city", city)
        .param("format", converter.getFormat()))
    .stream()
    .content()
    .collect(Collectors.joining())
    .map(converter::convert);
```

### Real-life scenario

A team shipped SSE streaming and it worked locally, but in production the answers arrived all at once after 30 seconds. The corporate ingress buffered responses and the load balancer closed idle connections after 60 seconds during long tool calls. Disabling proxy buffering for the stream path (`X-Accel-Buffering: no` on their NGINX ingress), emitting a `status` event when a tool started, and raising the idle timeout fixed both issues.

### Pitfalls

- **Proxy buffering**: NGINX, CDNs and some gateways buffer `text/event-stream` unless told not to.
- **Expecting `.entity()` on a stream**: there's no streaming entity API; collect the text first.
- **Assuming `content()` carries metadata**: switch to `chatResponse()` for usage and finish reasons.
- **Silent tool phases**: during tool calls no tokens flow, so send progress events or the UI looks frozen.
- **Errors after the first byte**: the HTTP status is already 200, so errors must be sent as events.
- **Blocking inside the Flux**: don't call blocking services inside `map` on a Netty event-loop thread.
