---
id: java-threads-executor-service
title: Runnable vs Callable, and why does production code submit tasks to an `ExecutorService` instead of calling `new Thread()`?
followUps:
  - q: What is the difference between `start()` and `run()` on a `Thread`?
    a: >-
      `start()` asks the JVM to create a new thread, which then calls `run()`. Calling `run()` directly just executes the
      method on the current thread like any other call, so nothing runs concurrently. Calling `start()` twice on the same
      thread throws `IllegalThreadStateException`.
  - q: A task submitted with `submit()` threw an exception and nothing was logged. Where did it go?
    a: >-
      `submit()` wraps the task in a `Future`, and the exception is stored there until someone calls `get()`, which
      rethrows it wrapped in `ExecutionException`. If nobody calls `get()`, it is silently lost. With `execute()` the
      exception reaches the thread's `UncaughtExceptionHandler` instead, so either log inside the task or always check
      the future.
  - q: How do you size a thread pool?
    a: >-
      For CPU-bound work, about the number of cores, since extra threads only add context switching. For I/O-bound work,
      more threads than cores, roughly `cores × (1 + wait time / compute time)`, then tune with load tests. Bound the
      queue too, because an unbounded queue hides overload until memory runs out. On Java 21, blocking I/O tasks can use
      virtual threads instead of a large pool.
difficulty: medium
tags: [concurrency]
order: 18
answer: >-
  `Runnable.run()` returns nothing and cannot throw checked exceptions, while `Callable.call()` returns a value and can
  throw, and submitting it gives you a `Future` for the result or the exception. Creating a raw `Thread` per task is
  expensive, unbounded and gives no lifecycle control. An `ExecutorService` reuses a set of threads, queues work,
  limits concurrency and shuts down cleanly with `shutdown()` and `awaitTermination()`. In production I prefer a
  `ThreadPoolExecutor` with a bounded queue, named threads and an explicit rejection policy over the `Executors`
  factory methods, because the fixed and single-thread pools use an unbounded queue and the cached pool creates
  unbounded threads.
---

### Definition

| | `Runnable` | `Callable<V>` |
| --- | --- | --- |
| Method | `void run()` | `V call() throws Exception` |
| Result | None | A value through `Future<V>` |
| Checked exceptions | Must be handled inside | Can be thrown; surface as `ExecutionException` from `get()` |
| Since | Java 1.0 | Java 5 |
| Accepted by | `Thread`, `execute()`, `submit()` | `submit()`, `invokeAll()`, `invokeAny()` |

A thread moves through the states `NEW` → `RUNNABLE` → (`BLOCKED`, `WAITING`, `TIMED_WAITING`) → `TERMINATED`, and these are exactly what a thread dump shows.

### The `Executors` factories

| Factory | Behaviour | Watch out for |
| --- | --- | --- |
| `newFixedThreadPool(n)` | `n` threads, unbounded queue | The queue grows without limit under overload |
| `newCachedThreadPool()` | New threads on demand, idle ones reused for 60 s | Unbounded thread creation under a burst |
| `newSingleThreadExecutor()` | One thread, tasks run in order | Unbounded queue |
| `newScheduledThreadPool(n)` | Delayed and periodic tasks | A periodic task that throws is silently cancelled |
| `newVirtualThreadPerTaskExecutor()` | One virtual thread per task (Java 21) | Limit calls to downstream systems yourself |

A `ThreadPoolExecutor` handles a new task in this order: start a core thread if below the core size, else queue it, else start an extra thread up to the maximum, else reject it. With an unbounded queue the maximum size is never used.

### Example

```java title="InvoiceJob.java"
ThreadFactory named = Thread.ofPlatform().name("invoice-", 0).factory();

ExecutorService pool = new ThreadPoolExecutor(
        4, 8,
        30, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(500),
        named,
        new ThreadPoolExecutor.CallerRunsPolicy());

List<Future<Invoice>> futures = new ArrayList<>();
for (Order order : orders) {
    Callable<Invoice> task = () -> invoiceService.generate(order);
    futures.add(pool.submit(task));
}

for (Future<Invoice> future : futures) {
    try {
        mailer.send(future.get(30, TimeUnit.SECONDS));
    } catch (ExecutionException e) {
        log.error("Invoice generation failed", e.getCause());
    }
}

pool.shutdown();
pool.awaitTermination(1, TimeUnit.MINUTES);
```

`CallerRunsPolicy` makes the submitting thread run the task itself when the queue is full, which naturally slows the producer down instead of dropping work. Since Java 19 `ExecutorService` is also `AutoCloseable`, so a try-with-resources block shuts it down and waits for running tasks.

### Real-life scenario

A nightly job created `new Thread()` per customer to generate invoices. With 40,000 customers it hit the OS thread limit and died with `OutOfMemoryError: unable to create native thread`. A pool of 8 threads with a bounded queue finished faster, because the database could only serve a few concurrent queries anyway.

### Pitfalls

- Never calling `shutdown()`. Non-daemon pool threads keep the JVM alive after `main` returns.
- Blocking forever on `future.get()` with no timeout.
- Unnamed threads. `pool-7-thread-3` in a thread dump tells you nothing during an incident.
