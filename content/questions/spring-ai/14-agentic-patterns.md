---
id: spring-ai-agentic-patterns
title: A product manager wants an "autonomous agent" for refund requests. Which agentic pattern would you build in Spring AI, and when would you not build an agent at all?
alsoAsked: What agentic patterns does Spring AI support, and what is the difference between a workflow and an agent?
followUps:
  - q: How do you implement routing reliably?
    a: >-
      Make the classifier return structured output, for example `.entity(RouteDecision.class)` with an enum field and a
      short reason, at a low temperature. Validate the enum in code, send low-confidence or unknown routes to a default or
      human queue, and measure classification accuracy on labelled examples, because a wrong route sends the request
      down the wrong prompt with full confidence.
  - q: How do you run the parallelisation pattern without exhausting threads or rate limits?
    a: >-
      Each `ChatClient.call()` blocks, so run the branches on virtual threads or a bounded executor and cap concurrency
      with a semaphore sized to your provider's rate limit. Set a timeout per branch and decide up front whether one
      failed branch fails the whole request or is dropped from the aggregate.
  - q: What keeps an evaluator-optimiser loop from running forever?
    a: >-
      A hard iteration cap, a clear pass criterion in the evaluator's structured output, and a budget on tokens or time.
      If the cap is reached, return the best attempt with a flag rather than looping. Spring AI's recursive advisors use
      the same idea with explicit attempt limits, such as `maxRepeatAttempts` on `StructuredOutputValidationAdvisor`.
  - q: What would make you move from a workflow to a real agent?
    a: >-
      When the steps genuinely can't be known in advance, such as an investigation that needs a different set of lookups
      each time, and when mistakes are cheap or reversible. Even then, keep the toolset small, cap tool calls, require
      confirmation for writes, and log every step so you can replay a run.
difficulty: hard
tags: [agents, architecture, senior]
order: 14
answer: >-
  I'd follow the split Spring AI's "Building Effective Agents" guide takes from Anthropic's research: workflows run LLM
  calls through code paths you define, while agents let the model choose its own steps and tools. The five workflow
  patterns are chain (fixed sequential steps), routing (classify, then send to a specialised prompt or model),
  parallelisation (independent calls run concurrently, then aggregated), orchestrator-workers (a model plans subtasks
  that workers execute) and evaluator-optimiser (generate, critique, refine). For refunds I'd build a workflow, not an
  autonomous agent: route by intent with structured output, fetch the order and policy with tools that check
  permissions, let the model draft a decision as a typed record, apply the money rules in Java, and pause refunds above
  a threshold for confirmation. Each step is testable and auditable, and cost is predictable. I'd skip LLMs entirely
  where a rule or a form does the job, and I'd only allow open-ended autonomy where the path really can't be known in
  advance and mistakes are cheap or reversible.
---

### Definition

| Pattern | Shape | Use when |
| --- | --- | --- |
| Chain | Step 1 output feeds step 2, and so on | Clear sequential steps; trade latency for accuracy |
| Routing | Classify, then dispatch to a specialised handler | Distinct input categories that need different prompts or models |
| Parallelisation | Run independent calls together, then aggregate | Many similar items, or several perspectives on one input |
| Orchestrator-workers | A model plans subtasks; workers run them; results merge | Subtasks can't be predicted up front |
| Evaluator-optimiser | Generate, evaluate against criteria, refine | Clear quality criteria and measurable gains from iteration |
| Agent | Model loops over tools until it decides it's done | Open-ended tasks where the path is unknown |

In Spring AI these are plain Java around `ChatClient`: `.entity()` for typed decisions, tools for actions, advisors for cross-cutting concerns, and recursive advisors for loops.

### Example

A routed refund workflow with typed decisions and the money rule in code:

```java title="RefundWorkflow.java"
public enum Intent { REFUND, WHERE_IS_MY_ORDER, OTHER }

public record RouteDecision(Intent intent, String reason) {}

public record RefundDraft(boolean eligible, BigDecimal amount, String explanation) {}

@Service
public class RefundWorkflow {

    private final ChatClient chatClient;
    private final OrderTools orderTools;
    private final RefundPolicy policy;

    public RefundWorkflow(ChatClient.Builder builder, OrderTools orderTools, RefundPolicy policy) {
        this.chatClient = builder.build();
        this.orderTools = orderTools;
        this.policy = policy;
    }

    public Outcome handle(String customerId, String message) {
        RouteDecision route = chatClient.prompt()
            .system("Classify the customer's message.")
            .user(message)
            .call()
            .entity(RouteDecision.class);

        if (route.intent() != Intent.REFUND) {
            return Outcome.handOff(route.intent());
        }

        RefundDraft draft = chatClient.prompt()
            .system(policy.asPromptText())
            .user(message)
            .tools(orderTools)
            .toolContext(Map.of("customerId", customerId))
            .call()
            .entity(RefundDraft.class, spec -> spec.validateSchema());

        if (!draft.eligible()) {
            return Outcome.rejected(draft.explanation());
        }
        if (draft.amount().compareTo(policy.autoApproveLimit()) > 0) {
            return Outcome.needsApproval(draft);
        }
        return Outcome.approved(draft);
    }
}
```

Parallelisation on virtual threads with a cap:

```java title="ParallelReview.java"
public List<String> reviewAll(List<String> contracts) throws InterruptedException {
    Semaphore permits = new Semaphore(4);
    try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
        List<Future<String>> futures = contracts.stream()
            .map(c -> executor.submit(() -> {
                permits.acquire();
                try {
                    return chatClient.prompt().user("List the termination clauses:\n" + c).call().content();
                } finally {
                    permits.release();
                }
            }))
            .toList();
        List<String> results = new ArrayList<>();
        for (Future<String> f : futures) {
            try {
                results.add(f.get(60, TimeUnit.SECONDS));
            } catch (ExecutionException | TimeoutException e) {
                results.add("REVIEW_FAILED");
            }
        }
        return results;
    }
}
```

### Real-life scenario

An e-commerce team prototyped an autonomous refund agent with eight tools, including `issueRefund`. In testing it issued a refund for an order that had been delivered 90 days earlier, because a customer's message said "your policy allows it". The production version was a routing workflow: the model classified intent and drafted a `RefundDraft`, Java code checked the eligibility window and amount, and refunds above 50 EUR waited for an agent's approval. Cost per request fell by about 60% because there was no open-ended tool loop, and every decision had an auditable record.

### Pitfalls

- **Agent by default**: autonomy adds cost, latency and failure modes; use the least autonomy that solves the problem.
- **Money or permission rules in prompts**: a prompt can be talked out of a rule; code can't.
- **Unbounded loops**: cap iterations and tool calls, and set a token budget per request.
- **Untyped hand-offs between steps**: passing free text from one step to the next compounds errors; pass records.
- **No step-level tracing**: without observations per call and tool, a bad final answer is impossible to debug.
