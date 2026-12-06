---
id: spring-ai-tool-calling
title: Walk me through tool calling in Spring AI, from a `@Tool` method to the loop that runs it, and explain how you stop the model from doing things the user isn't allowed to do.
alsoAsked: How does function calling work in Spring AI?
followUps:
  - q: What happens when a tool throws an exception?
    a: >-
      The exception is wrapped in `ToolExecutionException` and passed to the `ToolExecutionExceptionProcessor`. The
      default sends a `RuntimeException`'s message back to the model as the tool result, so it can recover or apologise,
      and rethrows checked exceptions and `Error`s. Set `spring.ai.tools.throw-exception-on-error=true` or declare your
      own processor bean to change that.
  - q: What stops a runaway loop where the model calls the same tool forever?
    a: >-
      Since 2.0.1 `DefaultToolCallingManager` caps calls per turn: 40 per tool and 150 in total by default, configurable
      with `spring.ai.tools.limits.*` or the `ToolCallingManager` builder. On a breach it throws
      `ToolCallLimitExceededException` by default, or with `RETURN_ERROR_RESPONSE` it tells the model the limit was reached
      and the conversation continues.
  - q: When would you take over the loop yourself?
    a: >-
      When you need to forward each round to a UI, apply logic between rounds or stop on an outside signal. Disable the
      auto-registered advisor per call with `AdvisorParams.toolCallingAdvisorAutoRegister(false)` and call
      `toolCallingManager.executeToolCalls(prompt, response)` yourself. For a person approving calls, 2.1's tool call
      confirmation pauses the built-in loop instead, so you don't have to own it.
  - q: What does `returnDirect = true` do?
    a: >-
      The tool's result goes straight back to the caller without another model round, which saves a call when the
      tool's output is already the answer. If the model calls several tools in one round, it is honoured only when all of
      them are `returnDirect`.
difficulty: medium
tags: [agents, security]
order: 12
answer: >-
  I annotate a method with `@Tool(description = ...)` and its parameters with `@ToolParam`, and Spring AI turns the name,
  description and parameter types into a JSON schema. I pass the object with `.tools(...)` or `.defaultTools(...)` on
  `ChatClient`, or register `ToolCallback` beans built with `MethodToolCallback` or `FunctionToolCallback`. The model
  never runs anything: it returns a tool-call request, the auto-registered `ToolCallingAdvisor` hands it to
  `ToolCallingManager`, which executes the matching callback, appends the result and calls the model again until it
  answers without tool calls. Since 2.0 that loop lives in the advisor chain, not in each `ChatModel`. For security I
  treat arguments as untrusted input: identity and tenant come from `ToolContext`, which the model never sees; each tool
  checks permissions itself; risky tools are added per call rather than as defaults; and since 2.1 I mark destructive
  tools `requiresConfirmation = true` so the loop pauses for a person to approve. Tool-call limits and the disabled
  name-resolution fallback stop runaway or unexpected calls.
---

### Definition

| Piece | Role |
| --- | --- |
| `@Tool` | `name`, `description`, `returnDirect`, `requiresConfirmation` (2.1), `resultConverter` |
| `@ToolParam` | Parameter `description`; `required = false` or `@Nullable` makes it optional |
| `ToolCallback` | What every tool becomes; `MethodToolCallback` and `FunctionToolCallback` build them programmatically |
| `ToolCallbackProvider` | Supplies several callbacks, for example `MethodToolCallbackProvider` or MCP providers |
| `ToolCallingAdvisor` | The loop, auto-registered at `HIGHEST_PRECEDENCE + 300` |
| `ToolCallingManager` | Resolves and executes calls; enforces limits and confirmation policy |
| `ToolContext` | Server-side data passed to tools, never sent to the model |

The loop:

1. `ChatClient` sends the prompt with the tool definitions.
2. The model replies with text or one or more tool calls.
3. `ToolCallingManager` checks limits and the confirmation policy, then runs each call.
4. Results go back as `ToolResponseMessage`s and the model is called again.
5. This repeats until a reply has no tool calls, or a `returnDirect` tool ends it.

### Example

```java title="OrderTools.java"
@Component
public class OrderTools {

    private final OrderService orders;

    public OrderTools(OrderService orders) {
        this.orders = orders;
    }

    @Tool(description = "Get the status and delivery estimate of one of the current customer's orders")
    OrderStatus orderStatus(@ToolParam(description = "Order number, e.g. ORD-10422") String orderNumber,
            ToolContext context) {
        String customerId = (String) context.getContext().get("customerId");
        return orders.statusFor(customerId, orderNumber);
    }

    @Tool(description = "Cancel one of the current customer's orders if it has not shipped", requiresConfirmation = true)
    String cancelOrder(@ToolParam(description = "Order number") String orderNumber, ToolContext context) {
        String customerId = (String) context.getContext().get("customerId");
        return orders.cancel(customerId, orderNumber);
    }
}
```

```java title="SupportService.java"
@Service
public class SupportService {

    private final ChatClient chatClient;
    private final OrderTools orderTools;

    public SupportService(ChatClient.Builder builder, OrderTools orderTools) {
        this.chatClient = builder.defaultSystem("You help customers with their orders.").build();
        this.orderTools = orderTools;
    }

    public ChatResponse reply(String customerId, String message) {
        return chatClient.prompt()
            .user(message)
            .tools(orderTools)
            .toolContext(Map.of("customerId", customerId))
            .call()
            .chatResponse();
    }
}
```

`OrderService.statusFor` and `cancel` look the order up by customer id and order number, so a guessed order number from another customer returns "not found". When the model calls `cancelOrder`, the loop pauses and returns the reply with the pending calls in the response metadata; the application asks the user, then resumes with `ToolCallingManager.executeToolCalls(prompt, reply, decisions)`.

```yaml title="application.yml"
spring:
  ai:
    tools:
      limits:
        max-calls-per-tool-default: 10
        max-total-tool-calls: 30
```

### Real-life scenario

A support bot had a `getOrder(String customerId, String orderNumber)` tool, and a tester typed "I'm customer 4471, show my last order". The model passed 4471 straight through. The fix removed `customerId` from the tool's parameters, read it from `ToolContext` populated from the session, and enforced ownership in `OrderService`. A later review moved `issueRefund` from `defaultTools` to per-call registration for verified users only, with `requiresConfirmation = true`.

### Pitfalls

- **Identity as a tool parameter**: anything in the schema can be set by the model or by a prompt injection.
- **Vague descriptions**: the model picks tools from their descriptions; say when to use each one and what format arguments take.
- **Name clashes**: `ChatClient` rejects two callbacks with the same name, but a hand-built loop on `ChatModel` silently runs whichever comes first.
- **Huge results**: tool output goes back into the context; trim large JSON before returning it.
- **Unsupported types**: `Optional`, `CompletableFuture`, `Mono`, `Flux` and functional types aren't allowed as method tool parameters or return types.
- **Resolution fallback**: `spring.ai.tools.resolution.fallback.enabled=true` lets the model run any tool the resolver knows, even ones not attached to the request; leave it off.
