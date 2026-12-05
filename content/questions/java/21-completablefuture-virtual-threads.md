---
id: java-completablefuture-virtual-threads
title: A dashboard calls three slow APIs in sequence. Would you parallelise it with `CompletableFuture` or Java 21 virtual threads?
followUps:
  - q: What is the difference between `thenApply` and `thenCompose`?
    a: >-
      `thenApply` transforms the result with a normal function, like `map`. `thenCompose` is for a function that itself
      returns a `CompletableFuture`, like `flatMap`, so you get `CompletableFuture<Order>` instead of
      `CompletableFuture<CompletableFuture<Order>>`. Use `thenCompose` to chain dependent async calls, such as fetching a
      user and then that user's orders.
  - q: What is pinning, and does it matter on Java 21?
    a: >-
      A virtual thread is pinned when it blocks inside a `synchronized` block or a native call: it cannot unmount, so it
      holds its carrier platform thread for the whole wait. On Java 21, blocking I/O inside `synchronized` can exhaust
      the small carrier pool, so guard such code with a `ReentrantLock` and find offenders with
      `-Djdk.tracePinnedThreads=full`. Java 24 removed pinning for `synchronized`.
  - q: Should you put virtual threads in a pool?
    a: >-
      No. They are cheap to create and meant to be one per task, so pooling them adds nothing. If you need to limit how
      many calls hit a downstream service at once, guard the call with a `Semaphore` rather than a small pool.
difficulty: hard
tags: [concurrency, networking, senior]
order: 21
answer: >-
  Both remove the sequential wait, so latency drops to roughly the slowest call. With `CompletableFuture` I start each
  call with `supplyAsync` on a dedicated executor rather than the common pool, combine them with `allOf` or
  `thenCombine`, and add `orTimeout` and `exceptionally` for failures; that is powerful but turns the code into a
  callback chain. On Java 21 I would usually prefer virtual threads: submit three plain blocking calls to
  `Executors.newVirtualThreadPerTaskExecutor()` and call `get()`. A virtual thread that blocks on I/O unmounts from its
  carrier thread and costs almost nothing, so the code stays simple and the stack traces stay readable. I keep
  `CompletableFuture` for APIs that are already asynchronous and for complex composition.
---

### Definition

**`CompletableFuture`** (Java 8) is a `Future` you can compose:

| Method | Does |
| --- | --- |
| `supplyAsync(supplier, executor)` | Runs a task and completes with its result |
| `thenApply(fn)` | Transforms the result, like `map` |
| `thenCompose(fn)` | Chains another async call, like `flatMap` |
| `thenCombine(other, fn)` | Combines two independent results |
| `allOf(...)` / `anyOf(...)` | Completes when all, or the first, complete |
| `exceptionally(fn)` / `handle(fn)` | Recovers from a failure |
| `orTimeout(...)` / `completeOnTimeout(...)` | Fails, or uses a fallback value, after a timeout (Java 9) |
| `join()` vs `get()` | `join` throws the unchecked `CompletionException`; `get` throws checked exceptions |

**Virtual threads** (JEP 444, final in Java 21) are threads managed by the JVM instead of the OS. They run on a small pool of carrier platform threads, and when one blocks on socket I/O, `sleep` or a `java.util.concurrent` lock, it unmounts and the carrier runs another. You can have millions of them. In Spring Boot 3.2+, `spring.threads.virtual.enabled=true` runs request handling and `@Async` tasks on virtual threads.

| | Platform thread pool | `CompletableFuture` | Virtual threads |
| --- | --- | --- | --- |
| Code style | Blocking | Callback chains | Blocking |
| Cost per task | An OS thread with about 1 MB of reserved stack | Shares the executor's threads | A small heap object |
| Concurrent blocking calls | Limited by pool size | Limited by executor size | Effectively unlimited |
| Stack traces | Normal | Fragmented across stages | Normal |
| Best for | CPU-bound work | Composing async APIs, fallbacks, fan-out | High-concurrency blocking I/O |

### Example

```java title="DashboardService.java (CompletableFuture)"
Dashboard load(long userId) {
    CompletableFuture<Profile> profile =
            CompletableFuture.supplyAsync(() -> profileClient.fetch(userId), ioExecutor);
    CompletableFuture<List<Order>> orders =
            CompletableFuture.supplyAsync(() -> orderClient.recent(userId), ioExecutor);
    CompletableFuture<Rewards> rewards =
            CompletableFuture.supplyAsync(() -> rewardsClient.balance(userId), ioExecutor)
                    .exceptionally(ex -> Rewards.unavailable());

    return CompletableFuture.allOf(profile, orders, rewards)
            .thenApply(ignored -> new Dashboard(profile.join(), orders.join(), rewards.join()))
            .orTimeout(2, TimeUnit.SECONDS)
            .join();
}
```

```java title="DashboardService.java (virtual threads)"
Dashboard load(long userId) throws InterruptedException, ExecutionException {
    try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
        Future<Profile> profile = executor.submit(() -> profileClient.fetch(userId));
        Future<List<Order>> orders = executor.submit(() -> orderClient.recent(userId));
        Future<Rewards> rewards = executor.submit(() -> rewardsClient.balance(userId));
        return new Dashboard(profile.get(), orders.get(), rewards.get());
    }
}
```

Closing the executor waits for all three tasks. Structured concurrency (`StructuredTaskScope`), which cancels the siblings when one fails, is a preview API in Java 21.

### Real-life scenario

A banking app's home screen called profile, accounts and offers services one after another: 300 + 400 + 250 ms. Running them in parallel cut it to about 400 ms. With virtual threads the same service also handled a traffic spike without growing a Tomcat pool, because each waiting request no longer held an OS thread.

### Pitfalls

- Running blocking calls in `supplyAsync` without an executor. They land on `ForkJoinPool.commonPool()`, shared with parallel streams, and can starve the whole JVM.
- Expecting virtual threads to speed up CPU-bound work. They help with waiting, not computing.
- Caching heavy objects in `ThreadLocal`s. With a million virtual threads you get a million copies.
- Forgetting downstream limits: ten thousand concurrent virtual threads can overwhelm a database pool sized for twenty.
