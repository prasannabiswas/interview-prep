---
id: spring-ai-evaluation-testing
title: How do you test a Spring AI feature when the model gives a slightly different answer on every run?
alsoAsked: How do you unit test and evaluate Spring AI code?
followUps:
  - q: Why does a Mockito mock of `ChatModel` fail with a `NullPointerException` inside `ChatClient`?
    a: >-
      `ChatClient` merges request options with `chatModel.getOptions()`, which is a default method on the interface. A
      Mockito mock returns null for it unless you stub it. Either stub `getOptions()` to return
      `ChatOptions.builder().build()`, or implement `ChatModel` with a lambda, since `call(Prompt)` is its only abstract
      method.
  - q: What does `RelevancyEvaluator` check, and what does `FactCheckingEvaluator` check?
    a: >-
      `RelevancyEvaluator` asks a judge model whether the response is in line with the query and the retrieved context,
      which suits RAG flows. `FactCheckingEvaluator` asks whether the claim in the response is supported by the given
      document, which targets hallucinations; it can run on a small dedicated model such as Bespoke-Minicheck through
      Ollama. Both return an `EvaluationResponse` with `isPass()`.
  - q: How do you keep evaluation tests from making CI flaky and expensive?
    a: >-
      Keep fast unit tests with a fake model on every build, and run LLM evaluations in a separate job, nightly or on
      prompt changes, against a fixed dataset. Assert on a pass rate across the set, such as at least 90%, rather than
      on every single case, and track the rate over time so a drop is visible.
difficulty: medium
tags: [testing, llm]
order: 18
answer: >-
  I split the tests into layers. Unit tests replace the model: `ChatModel` has one abstract method, so a lambda can
  return a canned `ChatResponse` and capture the `Prompt`, which lets me assert that the system prompt, retrieved
  context, tool wiring and parsing are right with no network and no randomness. Integration tests run against a real
  model in a container: Testcontainers' `OllamaContainer` gets a service connection from
  `spring-ai-spring-boot-testcontainers`, and pgvector runs the same way, so the whole RAG path runs locally. For answer
  quality I use evaluators: `RelevancyEvaluator` and `FactCheckingEvaluator` implement `Evaluator`, use a judge model,
  and return pass or fail with feedback. I run them over a dataset of real questions and assert a pass rate, not exact
  strings. Non-determinism is handled by testing properties instead of wording, using low temperature where the model
  allows it, and keeping deterministic checks such as schema, citations present and no foreign-tenant documents.
---

### Definition

| Layer | What it proves | Tools |
| --- | --- | --- |
| Unit | Prompt building, advisor wiring, parsing, tool logic | Lambda `ChatModel`, plain JUnit; call tool methods directly |
| Integration | Real provider APIs, vector store, ETL, RAG end to end | Testcontainers `OllamaContainer`, pgvector; `@ServiceConnection` |
| Evaluation | Answer quality: relevance, faithfulness | `RelevancyEvaluator`, `FactCheckingEvaluator`, custom `Evaluator`s |
| Contract | Custom stores behave like built-in ones | `spring-ai-test` base classes such as `AbstractSessionRepositoryContractTests` |

`EvaluationRequest` takes the user text, the context documents and the response text; `EvaluationResponse` exposes `isPass()`, `getScore()` and `getFeedback()`.

### Example

A unit test with a fake model that captures the prompt:

```java title="RefundAssistantTest.java"
class RefundAssistantTest {

    @Test
    void sendsPolicyLimitInSystemPromptAndReturnsAnswer() {
        AtomicReference<Prompt> sent = new AtomicReference<>();
        ChatModel fake = prompt -> {
            sent.set(prompt);
            return new ChatResponse(List.of(new Generation(new AssistantMessage("Refund approved."))));
        };

        var assistant = new RefundAssistant(ChatClient.builder(fake), new ClassPathResource("prompts/refund-system.st"));

        String reply = assistant.reply("Item arrived broken", Locale.UK);

        assertThat(reply).isEqualTo("Refund approved.");
        assertThat(sent.get().getSystemMessage().getText()).contains("200 EUR");
        assertThat(sent.get().getUserMessage().getText()).isEqualTo("Item arrived broken");
    }
}
```

An integration test with Ollama and pgvector in containers, plus a relevancy check:

```java title="PolicyRagIT.java"
@SpringBootTest
@Testcontainers
class PolicyRagIT {

    @Container
    @ServiceConnection
    static OllamaContainer ollama = new OllamaContainer("ollama/ollama:latest");

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("pgvector/pgvector:pg17");

    @Autowired PolicyService policyService;
    @Autowired ChatClient.Builder judgeBuilder;

    @Test
    void answersAreRelevantToRetrievedPolicies() {
        List<String> questions = List.of(
            "How many days of parental leave do employees in Germany get?",
            "Can I carry unused holiday into next year?");

        long passed = questions.stream().filter(q -> {
            PolicyAnswer answer = policyService.ask(q);
            var request = new EvaluationRequest(q, answer.sources(), answer.text());
            return new RelevancyEvaluator(judgeBuilder).evaluate(request).isPass();
        }).count();

        assertThat((double) passed / questions.size()).isGreaterThanOrEqualTo(0.9);
    }
}
```

```yaml title="src/test/resources/application.yml"
spring:
  ai:
    ollama:
      init:
        pull-model-strategy: when_missing
      chat:
        model: llama3.2
      embedding:
        model: nomic-embed-text
    vectorstore:
      pgvector:
        initialize-schema: true
        dimensions: 768
```

`PolicyService.ask` returns the answer text and the retrieved documents, read from the `DOCUMENT_CONTEXT` metadata. In a real suite the questions come from a file of 100 or more cases, and the threshold is a pass rate.

### Real-life scenario

A team's tests asserted exact answer strings and broke every time the provider updated the model, so people started ignoring red builds. They split the suite: unit tests with a fake model checked prompts, filters and parsing on every commit in under a second, and a nightly job ran 150 HR questions through Ollama and pgvector containers, scored with `RelevancyEvaluator` and `FactCheckingEvaluator` on a separate judge model. The nightly pass rate became a tracked number, and a prompt change that dropped it from 93% to 81% was caught before release.

### Pitfalls

- **Exact-string assertions on model output**: they fail on harmless rewording; assert properties or use evaluators.
- **The same model as judge**: it tends to approve its own mistakes; use a different, ideally stronger, judge.
- **Large model pulls in CI**: pulling a multi-gigabyte model on every run is slow; cache the image or use a small model for integration tests.
- **Tiny evaluation sets**: five questions can't detect a regression; build the set from real traffic.
- **Untested tools**: tool methods are plain Java; unit-test their permission checks directly, without a model.
