---
id: java-final-finally-finalize
title: final, finally and finalize sound alike. What does each one do, and why should new code never rely on `finalize()`?
followUps:
  - q: If a `final` field holds a `List`, can the list still change?
    a: >-
      Yes. `final` only stops the reference from being reassigned; the object it points to can still be mutated, so
      `items.add(x)` works on a `final List`. For a truly unmodifiable value, store `List.copyOf(source)` and expose no
      mutators.
  - q: Does `finally` always run?
    a: >-
      It runs whether the `try` completes normally, returns or throws, including after a `return` inside `try`. It does
      not run if the JVM stops first: `System.exit()`, a crash, the process being killed, or a daemon thread cut off at
      shutdown. Never `return` from a `finally` block, because it silently discards any exception that was in flight.
  - q: What replaces `finalize()` for releasing native resources?
    a: >-
      Make the class `AutoCloseable` and have callers use try-with-resources, so cleanup is deterministic. As a safety
      net for callers who forget, register a `java.lang.ref.Cleaner` action, which runs after the object becomes
      unreachable without the resurrection and ordering problems of finalizers.
difficulty: easy
tags: [operators, memory]
order: 13
answer: >-
  They are unrelated. `final` is a modifier: a final variable cannot be reassigned, a final method cannot be
  overridden, and a final class such as `String` cannot be extended. `finally` is the block after `try`/`catch` that
  runs whether or not an exception was thrown, used for cleanup. `finalize()` was a method the garbage collector might
  call before reclaiming an object; it was deprecated in Java 9 and marked for removal in Java 18 because there is no
  guarantee when or even whether it runs, it slows garbage collection and it can resurrect objects, so new code uses
  try-with-resources or a `Cleaner` instead.
---

### Definition

| | Kind | Meaning |
| --- | --- | --- |
| `final` variable | Modifier | Assigned once. For a reference, the reference is fixed, not the object |
| `final` method | Modifier | Cannot be overridden |
| `final` class | Modifier | Cannot be extended (`String`, `Integer`, records) |
| `finally` | Block | Runs after `try`/`catch` on every normal or exceptional exit |
| `finalize()` | Method on `Object` | Called by the GC at some unknown point, if ever. Deprecated for removal (JEP 421) |

Local variables that are never reassigned are *effectively final*, which is what lambdas and anonymous classes require when they capture them.

### Example

```java title="FinallyDemo.java"
static int read() {
    int value = 1;
    try {
        return value;   // the return value 1 is saved here
    } finally {
        value = 2;      // runs before the method returns, but the saved value is already 1
    }
}
```

`read()` returns `1`. The `finally` block runs, but changing a local variable cannot change a value that has already been chosen for return. A `return` inside `finally`, on the other hand, would override it.

### Real-life scenario

Older code closed JDBC connections in `finalize()` "just in case". Under load the GC did not finalize objects quickly enough, the pool ran dry and requests timed out. Moving to try-with-resources released each connection the moment the block ended. Since Java 18 you can run with `--finalization=disabled` to check that nothing still depends on finalizers.

### Pitfalls

- Assuming `final` means immutable. It only fixes the reference.
- Putting a `return` or a `throw` in `finally`. It hides the original exception.
- Relying on `finalize()` or `System.gc()` for cleanup. Neither is guaranteed to do anything at a useful time.
