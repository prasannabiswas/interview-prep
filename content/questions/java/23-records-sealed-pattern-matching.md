---
id: java-records-sealed-pattern-matching
title: How do records, sealed interfaces and pattern matching for `switch` in Java 21 change the way you model something like a payment result?
followUps:
  - q: Can you use a record as a JPA entity?
    a: >-
      No. JPA needs a no-argument constructor, mutable fields it can set after loading, and non-final classes it can
      proxy for lazy loading, and records offer none of those. Use records for DTOs, request and response bodies, and
      query projections, which Spring Data JPA supports directly.
  - q: Is a record immutable?
    a: >-
      Only shallowly. Its fields are `final`, but a record holding a `List` still exposes a mutable list if the caller
      passed one in. Copy it in a compact constructor with `items = List.copyOf(items);`, which also rejects nulls.
  - q: Why is an exhaustive `switch` over a sealed interface better than an `if`/`instanceof` chain with an `else`?
    a: >-
      The compiler knows every permitted subtype, so it rejects a `switch` that misses one. When someone adds a new
      `PaymentResult` type, every switch that handles results fails to compile until it is updated, instead of silently
      falling into a default branch in production.
difficulty: medium
tags: [oop]
order: 23
answer: >-
  A record is a transparent, immutable data carrier: one line gives you private final fields, a canonical constructor,
  accessors, `equals`, `hashCode` and `toString`, and a compact constructor can validate the input. A sealed interface
  lists exactly which types may implement it, so the set of possible results is closed and known to the compiler.
  Pattern matching for `switch`, final in Java 21, lets me switch on the type, deconstruct record components and add
  `when` guards, and the compiler checks that every permitted type is handled without a `default`. Together they model
  "one of these known shapes" as plain data, and adding a new case breaks the build wherever it is not handled instead
  of failing at run time.
---

### Definition

| Feature | Final in | What it gives you |
| --- | --- | --- |
| Records | Java 16 | Immutable data classes in one line |
| Pattern matching for `instanceof` | Java 16 | `if (result instanceof Paid p)` with no cast |
| Sealed classes and interfaces | Java 17 | A closed set of subtypes the compiler knows about |
| Pattern matching for `switch` | Java 21 | Type patterns, `when` guards, `case null`, exhaustiveness checks |
| Record patterns | Java 21 | Deconstruct `Paid(var txnId, var amount)` in `instanceof` and `switch` |

A record is implicitly `final`, extends `java.lang.Record`, and cannot declare extra instance fields. It can implement interfaces and add methods, static fields and extra constructors. Accessors are named after the components: `txnId()`, not `getTxnId()`.

### Example

```java title="PaymentResult.java"
sealed interface PaymentResult permits Paid, Declined, Pending {}

record Paid(String txnId, BigDecimal amount) implements PaymentResult {
    Paid {
        Objects.requireNonNull(txnId, "txnId");
        if (amount.signum() < 0) throw new IllegalArgumentException("amount must not be negative");
    }
}

record Declined(String reason, boolean retryable) implements PaymentResult {}

record Pending(Instant checkAgainAt) implements PaymentResult {}
```

```java title="PaymentMessages.java"
static String message(PaymentResult result) {
    return switch (result) {
        case Paid(var txnId, var amount) when amount.signum() == 0 -> "Card verified, ref " + txnId;
        case Paid(var txnId, var amount) -> "Paid ₹" + amount + ", ref " + txnId;
        case Declined(var reason, var retryable) when retryable -> "Declined: " + reason + ". Please try again.";
        case Declined d -> "Declined: " + d.reason();
        case Pending p -> "Processing, we will update you by " + p.checkAgainAt();
    };
}
```

There is no `default` branch. Add `record Refunded(...) implements PaymentResult` to the `permits` list and this method stops compiling until it handles refunds.

### Real-life scenario

A payment response used to be one class with a `status` enum and nullable `txnId`, `reason` and `retryAt` fields, so code had to remember which fields were valid for which status, and a declined payment with a transaction id was representable. With a sealed hierarchy of records, each outcome carries exactly its own data and impossible states cannot be constructed.

### Pitfalls

- Treating records as entities or builders for mutable state. They are values.
- Assuming deep immutability. Copy mutable components in the compact constructor.
- Adding a `default` branch to a switch over a sealed type. It silences the exhaustiveness check you wanted.
