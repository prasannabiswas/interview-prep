---
id: spring-async-scheduled
title: Your `@Async` method still runs on the caller's thread, and a nightly `@Scheduled` export delays every other scheduled job by an hour. What is going on in each case?
alsoAsked: What are the common pitfalls of @Async and @Scheduled in Spring?
followUps:
  - q: How do exceptions from `@Async` methods reach you?
    a: >-
      It depends on the return type. With `CompletableFuture` or `Future`, the exception completes the future and the
      caller sees it on `join()`, `get()` or in `exceptionally`. With `void` there is no caller to receive it, so it goes
      to an `AsyncUncaughtExceptionHandler`, which only logs by default; register your own through `AsyncConfigurer` if
      failures need alerting. `ListenableFuture` was removed in Spring 7, so use `CompletableFuture`.
  - q: You run three replicas and the nightly job runs three times. How do you fix it?
    a: >-
      Spring's scheduler is local to each JVM and has no cluster coordination. Either take a distributed lock per run,
      for example with the ShedLock library backed by the database, or move the trigger out of the app into a single
      scheduler such as a Kubernetes CronJob that calls an endpoint or starts a one-off task. Make the job idempotent
      either way, because a lock can expire mid-run.
  - q: What changes when you enable virtual threads with `spring.threads.virtual.enabled=true`?
    a: >-
      Spring Boot switches `@Async` to a `SimpleAsyncTaskExecutor` that starts a virtual thread per task, with no pool
      and no queue, and `@Scheduled` to a `SimpleAsyncTaskScheduler` that fires each execution on a new virtual thread,
      so a long job no longer blocks the others. Fixed-delay tasks still share the single scheduler thread, so prefer
      fixed rate or cron there. Unlimited concurrency can now overwhelm a downstream service, so cap it, for example
      with Spring 7's `@ConcurrencyLimit` on the method.
difficulty: medium
tags: [spring, concurrency]
order: 12
answer: >-
  `@Async` is applied by a proxy, so it only works when the call comes through the bean's proxy and `@EnableAsync` is
  on. A call from another method of the same class, a `private` or `final` method, or an object created with `new`
  runs synchronously on the caller's thread. The executor matters too: plain Spring uses a unique `TaskExecutor` bean
  or one named `taskExecutor`, and otherwise falls back to `SimpleAsyncTaskExecutor`, which starts a new thread per
  call with no limit. Spring Boot instead auto-configures `applicationTaskExecutor`, a pool of 8 core threads with an
  unbounded queue. `@Scheduled` runs on a single-threaded scheduler by default, in plain Spring and in Boot, so one
  hour-long job holds that thread and every other job waits behind it. I give each workload a named, bounded executor
  (`@Async("mailExecutor")`), raise `spring.task.scheduling.pool.size` or hand long jobs to an executor, and remember
  that each replica runs its own scheduler.
---

### Definition

| | Plain Spring | Spring Boot |
| --- | --- | --- |
| `@Async` executor | Unique `TaskExecutor` bean, else an `Executor` named `taskExecutor`, else `SimpleAsyncTaskExecutor` (new thread per task) | `applicationTaskExecutor`: `ThreadPoolTaskExecutor`, 8 core threads, unbounded queue; `SimpleAsyncTaskExecutor` on virtual threads if enabled |
| `@Scheduled` scheduler | Unique `TaskScheduler` bean, else one named `taskScheduler`, else a local single-threaded scheduler | `ThreadPoolTaskScheduler` with 1 thread (`spring.task.scheduling.pool.size`); `SimpleAsyncTaskScheduler` on virtual threads |

| `@Scheduled` option | Meaning |
| --- | --- |
| `fixedRate` | Start every N, measured from the previous start |
| `fixedDelay` | Wait N after the previous run finishes |
| `cron` (+ `zone`) | Six fields, seconds first: `"0 0 2 * * *"` is 02:00 every day |
| `initialDelay`, `timeUnit` | Delay before the first run, and the unit for the numbers |

`@Scheduled` methods must return `void` and take no arguments, except reactive methods, which may return a `Publisher`. An exception from a run is logged and the schedule carries on.

### Example

```java title="AsyncConfig.java"
@Configuration
@EnableAsync
@EnableScheduling
class AsyncConfig {

    @Bean
    ThreadPoolTaskExecutor mailExecutor() {
        var executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(8);
        executor.setQueueCapacity(500);
        executor.setThreadNamePrefix("mail-");
        executor.setRejectedExecutionHandler(new ThreadPoolExecutor.CallerRunsPolicy());
        return executor;
    }
}
```

```java title="ReceiptMailer.java"
@Service
public class ReceiptMailer {
    private final MailClient mail;

    public ReceiptMailer(MailClient mail) {
        this.mail = mail;
    }

    @Async("mailExecutor")
    public CompletableFuture<Void> send(Order order) {
        mail.sendReceipt(order.email(), order.id());
        return CompletableFuture.completedFuture(null);
    }
}
```

```java title="ReportJobs.java"
@Component
class ReportJobs {

    @Scheduled(cron = "0 0 2 * * *", zone = "Asia/Kolkata")
    void nightlyExport() { /* runs for about an hour */ }

    @Scheduled(fixedDelay = 30, timeUnit = TimeUnit.SECONDS)
    void pollPendingPayments() { /* should run every 30 seconds */ }
}
```

With the default single scheduler thread, `pollPendingPayments` does not run at all between 02:00 and 03:00. Setting `spring.task.scheduling.pool.size=4` lets both run.

### Real-life scenario

Payments made between 2 and 3 a.m. stayed "pending" until after 3, and support blamed the payment provider. The real cause was the nightly export holding the only scheduler thread for an hour, so the 30-second payment poll never got a turn. Raising the scheduler pool size, and moving the export's heavy work onto its own executor, fixed it, and a thread-name prefix on each pool made the next investigation a single thread dump.

### Pitfalls

- Calling an `@Async` method from the same class. It runs synchronously.
- Boot's default executor has an unbounded queue, so under load tasks pile up in memory and latency grows without any error.
- In Spring Boot, declaring any `Executor` bean makes the auto-configured `applicationTaskExecutor` back off, so every unqualified `@Async` now runs on your executor. `spring.task.execution.mode=force` keeps the auto-configured one.
- `@Async` methods lose the caller's transaction, request context and security context.
- Running `@Scheduled` jobs on every replica without a lock.
