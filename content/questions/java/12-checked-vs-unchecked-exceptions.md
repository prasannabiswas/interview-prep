---
id: java-checked-vs-unchecked-exceptions
title: How do you decide between a checked and an unchecked exception, and what does try-with-resources fix that `finally` didn't?
followUps:
  - q: What are suppressed exceptions?
    a: >-
      If the body of a try-with-resources block throws and then `close()` throws too, the close exception is not allowed
      to hide the original one. It is attached to it and can be read with `getSuppressed()`. With a hand-written
      `finally`, the exception from `close()` would replace the real failure.
  - q: Your lambda calls a method that throws `IOException`, and it won't compile. What are your options?
    a: >-
      Standard functional interfaces like `Function` do not declare checked exceptions. Catch it inside the lambda and
      rethrow it as `UncheckedIOException`, move the call into a helper method that does that, or define your own
      functional interface whose method declares `throws IOException`.
  - q: What exception-handling mistakes do you look for in code review?
    a: >-
      Empty catch blocks that swallow errors, catching `Exception` or `Throwable` too broadly, logging and rethrowing so
      the same error is logged several times, throwing a new exception without passing the cause, and using exceptions
      for normal control flow. Each one makes production incidents harder to diagnose.
difficulty: medium
tags: [architecture, oop]
order: 12
answer: >-
  Checked exceptions extend `Exception` but not `RuntimeException`, and the compiler forces callers to catch or declare
  them, so they suit failures a caller can reasonably recover from, like a missing file. Unchecked exceptions extend
  `RuntimeException` and usually signal programming errors or failures no nearby caller can fix; most modern
  frameworks, Spring included, use them so they do not leak through every method signature. For business errors I
  create a custom unchecked exception with a clear message and the original cause. Try-with-resources closes every
  `AutoCloseable` automatically in reverse order, even when the body throws, and keeps a failure in `close()` as a
  suppressed exception instead of letting it hide the real one.
---

### Definition

```text title="Exception hierarchy"
Throwable
├── Error                    OutOfMemoryError, StackOverflowError: don't catch
└── Exception                checked: IOException, SQLException, ...
    └── RuntimeException     unchecked: NullPointerException, IllegalArgumentException, ...
```

| | Checked | Unchecked |
| --- | --- | --- |
| Extends | `Exception` (not `RuntimeException`) | `RuntimeException` or `Error` |
| Compiler | Must catch or declare with `throws` | No requirement |
| Typical meaning | Recoverable condition outside the program's control | Bug, invalid argument or unrecoverable failure |
| Examples | `IOException`, `SQLException`, `InterruptedException` | `NullPointerException`, `IllegalStateException`, `DataAccessException` |

### try-with-resources

Any `AutoCloseable` declared in the `try (...)` header is closed when the block exits, in reverse order of declaration, whether it exits normally or by an exception.

```java title="LogScanner.java"
static long countErrors(Path logFile) throws IOException {
    try (BufferedReader reader = Files.newBufferedReader(logFile)) {
        return reader.lines().filter(line -> line.contains("ERROR")).count();
    }
}
```

### Custom exceptions

```java title="InsufficientBalanceException.java"
public class InsufficientBalanceException extends RuntimeException {
    private final String accountId;

    public InsufficientBalanceException(String accountId, BigDecimal shortBy) {
        super("Account " + accountId + " is short by " + shortBy);
        this.accountId = accountId;
    }

    public String accountId() {
        return accountId;
    }
}
```

When you translate a low-level exception, always pass it on as the cause: `throw new PaymentFailedException("Capture failed for " + orderId, e);`. Without the cause, the original stack trace is lost.

### Real-life scenario

Spring wraps JDBC's checked `SQLException` in its unchecked `DataAccessException` hierarchy, so repository code does not need `throws` clauses everywhere. A `@RestControllerAdvice` then maps domain exceptions such as `InsufficientBalanceException` to HTTP responses, and `@Transactional` rolls back automatically because they are unchecked.

### Pitfalls

- `catch (Exception e) {}` hides real failures. At minimum log it with the stack trace, or let it propagate.
- Catching `InterruptedException` and ignoring it. Restore the flag with `Thread.currentThread().interrupt()`.
- Declaring `throws Exception` on every method, which tells callers nothing.
