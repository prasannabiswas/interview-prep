---
id: java-volatile-synchronized-happens-before
title: A `running` flag set to false by one thread never stops the loop in another. How do `volatile`, `synchronized` and happens-before fix it?
followUps:
  - q: Is `volatile int count` enough for `count++` from several threads?
    a: >-
      No. `count++` is three steps (read, add, write), and two threads can read the same value and both write the same
      result, losing an increment. `volatile` gives visibility, not atomicity. Use `AtomicInteger.incrementAndGet()`,
      `LongAdder` for heavily contended counters, or a `synchronized` block.
  - q: Why does double-checked locking for a singleton need `volatile`?
    a: >-
      Without a happens-before edge, the write of the reference can become visible to another thread before the writes
      made inside the constructor. That thread sees a non-null but half-built instance. Declaring the field `volatile`
      prevents it; simpler alternatives are an enum singleton or the holder-class idiom, which rely on class
      initialisation being thread-safe.
  - q: What does a `synchronized` static method lock on, compared with an instance method?
    a: >-
      An instance method locks on `this`, and a static method locks on the `Class` object, such as `Counter.class`.
      They are different monitors, so a static and an instance synchronized method of the same class do not block each
      other, which surprises people who protect a static field from an instance method.
difficulty: hard
tags: [concurrency, memory, senior]
order: 19
answer: >-
  The bug is visibility. Without a happens-before relationship, the Java Memory Model does not guarantee that one
  thread ever sees another thread's write, and the JIT is free to hoist the read out of the loop. Declaring the flag
  `volatile` fixes it, because a write to a volatile variable happens-before every later read of that variable, and the
  compiler and CPU may not reorder accesses across it. `synchronized` gives mutual exclusion and visibility: releasing
  a monitor happens-before the next acquisition of the same monitor. `volatile` is enough for a simple flag, but not
  for compound actions like `count++`, which need `synchronized`, a lock or an atomic class.
---

### Definition

Each thread may keep values in registers and CPU caches, and the compiler and CPU reorder instructions when a single thread cannot tell the difference. The **Java Memory Model** defines when a write by one thread must be visible to another, through **happens-before** edges:

- Program order: each action in a thread happens-before the next action in that thread.
- Unlocking a monitor happens-before every later lock of the same monitor.
- A write to a `volatile` field happens-before every later read of that field.
- `Thread.start()` happens-before anything in the started thread; everything in a thread happens-before another thread returns from `join()` on it.
- Submitting a task to an executor happens-before the task runs; the task's completion happens-before `Future.get()` returns.
- `final` fields set in a constructor are visible to all threads once construction finishes, provided `this` did not escape.

| | `volatile` | `synchronized` | `AtomicInteger` and friends |
| --- | --- | --- | --- |
| Visibility | Yes | Yes | Yes |
| Atomic compound actions | No | Yes | Yes, for single-variable operations (`incrementAndGet`, `compareAndSet`) |
| Mutual exclusion | No | Yes | No, uses lock-free CAS retries |
| Blocks threads | Never | Waiting threads block on the monitor | Never |
| Typical use | Flags, safely publishing a reference | Invariants across several fields | Counters, sequence numbers |

### Example

```java title="Poller.java"
class Poller implements Runnable {
    private volatile boolean running = true;

    @Override
    public void run() {
        while (running) {
            pollQueue();
        }
    }

    public void stop() {
        running = false;
    }
}
```

```java title="Stats.java"
class Stats {
    private final AtomicLong hits = new AtomicLong();
    private long totalMillis;
    private long requests;

    void recordHit() {
        hits.incrementAndGet();
    }

    synchronized void recordLatency(long millis) {
        totalMillis += millis;
        requests++;
    }

    synchronized double averageLatency() {
        return requests == 0 ? 0 : (double) totalMillis / requests;
    }
}
```

A single counter only needs an atomic. The two latency fields must change together, so both writes and the read share one lock; otherwise a reader could see the new total with the old count.

### Real-life scenario

A message consumer's shutdown hook set `running = false`, but pods took the full 30-second grace period to stop and were then killed mid-message. The loop worked on a laptop and failed after the JIT compiled it in production. Making the flag `volatile` let the loop see the change and exit cleanly.

### Pitfalls

- Using `volatile` for check-then-act logic like "if not initialised, initialise". Two threads can both pass the check.
- Synchronizing on different objects for the same data, or on a field that gets reassigned.
- Holding a lock while doing slow I/O, which turns a visibility fix into a throughput problem.
