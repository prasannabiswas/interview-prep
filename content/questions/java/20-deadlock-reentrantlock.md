---
id: java-deadlock-reentrantlock
title: Your service hangs, and a thread dump shows two threads BLOCKED waiting on each other. How do you confirm a deadlock and prevent it?
followUps:
  - q: What is the difference between deadlock, livelock and starvation?
    a: >-
      In a deadlock threads wait forever and do nothing. In a livelock they keep running but keep reacting to each
      other, for example both backing off and retrying in lockstep, so no work completes. Starvation is one thread never
      getting a resource because others keep taking it, which fair locks or randomised back-off help with.
  - q: When would you use a `ReadWriteLock` or `StampedLock`?
    a: >-
      When data is read far more often than written, like a configuration snapshot or reference-data cache. A
      `ReentrantReadWriteLock` lets many readers in at once while a writer gets exclusive access. `StampedLock` adds
      optimistic reads that take no lock and validate afterwards, but it is not reentrant and is easier to misuse.
  - q: Can the database deadlock even if your Java code is fine?
    a: >-
      Yes. Two transactions updating the same rows in opposite order deadlock inside the database, which detects it and
      aborts one of them, for example with PostgreSQL's `deadlock detected` error. The fixes mirror Java: touch rows in
      a consistent order such as by id, keep transactions short, and retry the aborted one.
difficulty: hard
tags: [concurrency, senior]
order: 20
answer: >-
  A deadlock needs four conditions at once: mutual exclusion, hold-and-wait, no preemption and a circular wait, such as
  thread 1 holding account A's lock while waiting for B, and thread 2 holding B while waiting for A. I confirm it with
  `jstack <pid>` or `jcmd <pid> Thread.print`, which reports "Found one Java-level deadlock" with both stacks, or in
  code with `ThreadMXBean.findDeadlockedThreads()`. To prevent it I break the circular wait by always acquiring locks
  in one global order, such as by account id, keep lock scopes small and never call external code while holding a
  lock. Where a fixed order is impossible, `ReentrantLock.tryLock` with a timeout lets a thread back off instead of
  waiting forever.
---

### Definition

| Condition | Meaning | How to break it |
| --- | --- | --- |
| Mutual exclusion | Only one thread can hold the resource | Use lock-free or immutable data where possible |
| Hold and wait | A thread holds one lock while waiting for another | Acquire everything at once, or nothing |
| No preemption | A lock cannot be taken away | `tryLock` with a timeout, then release and retry |
| Circular wait | T1 waits for T2, which waits for T1 | A global lock order |

### Example

```java title="TransferService.java (deadlocks)"
void transfer(Account from, Account to, BigDecimal amount) {
    synchronized (from) {
        synchronized (to) {
            from.debit(amount);
            to.credit(amount);
        }
    }
}
```

`transfer(a, b)` and `transfer(b, a)` running at the same time lock in opposite orders, and each waits forever for the other.

```java title="TransferService.java (lock ordering)"
void transfer(Account from, Account to, BigDecimal amount) {
    Account first = from.id() < to.id() ? from : to;
    Account second = (first == from) ? to : from;
    synchronized (first) {
        synchronized (second) {
            from.debit(amount);
            to.credit(amount);
        }
    }
}
```

```java title="TransferService.java (tryLock)"
boolean tryTransfer(Account from, Account to, BigDecimal amount) throws InterruptedException {
    if (from.lock().tryLock(100, TimeUnit.MILLISECONDS)) {
        try {
            if (to.lock().tryLock(100, TimeUnit.MILLISECONDS)) {
                try {
                    from.debit(amount);
                    to.credit(amount);
                    return true;
                } finally {
                    to.lock().unlock();
                }
            }
        } finally {
            from.lock().unlock();
        }
    }
    return false;
}
```

Here each `Account` owns a `ReentrantLock`. If the second lock is not available in time, the first is released and the caller can retry after a short random delay.

```text title="jstack output (trimmed)"
Found one Java-level deadlock:
=============================
"transfer-1":
  waiting to lock monitor 0x00007f3a1c00a2b8 (object 0x000000071a2b3c48, a com.bank.Account),
  which is held by "transfer-2"
"transfer-2":
  waiting to lock monitor 0x00007f3a1c00c118 (object 0x000000071a2b3d10, a com.bank.Account),
  which is held by "transfer-1"
```

### synchronized vs ReentrantLock

| | `synchronized` | `ReentrantLock` |
| --- | --- | --- |
| Release | Automatic at the end of the block | Manual `unlock()` in `finally` |
| Try or time out | No | `tryLock()`, `tryLock(timeout, unit)` |
| Interruptible wait | No | `lockInterruptibly()` |
| Fairness | No | Optional: `new ReentrantLock(true)` |
| Conditions | One wait set (`wait`/`notify`) | Several `Condition` objects |
| Reentrant | Yes | Yes |

### Real-life scenario

A wallet service froze every few days under peak load. Thread dumps taken a few seconds apart showed the same two request threads `BLOCKED`, each holding one wallet and waiting for the other: two users had paid each other at the same moment. Ordering the locks by wallet id removed the cycle.

### Pitfalls

- Forgetting `unlock()` in a `finally` block. An exception leaves the lock held forever.
- Calling a listener, callback or remote service while holding a lock. You no longer control which locks get taken next.
- Taking a single thread dump. Take three, a few seconds apart, to tell a deadlock from a slow lock holder.
