---
id: java-abstract-class-vs-interface
title: Since Java 8 interfaces can have method bodies. When would you still choose an abstract class, and where do sealed types fit in?
followUps:
  - q: Two interfaces give your class the same default method. What happens?
    a: >-
      The class does not compile until it overrides the method itself. Inside the override it can pick one or combine
      them with `A.super.method()` and `B.super.method()`. If a superclass already declares that method, the class's
      version wins over any interface default (the "class wins" rule).
  - q: Why can't an interface have instance fields or a constructor?
    a: >-
      An interface describes a capability any class can add, including classes that already extend something else, so
      it cannot own per-object state or take part in construction. Any field declared in an interface is implicitly
      `public static final`, a constant. State and constructors belong in a class, which is exactly why abstract classes
      still exist.
  - q: What is a functional interface, and is `@FunctionalInterface` required?
    a: >-
      It is an interface with exactly one abstract method, so a lambda or method reference can implement it, such as
      `Runnable`, `Comparator` or `Function`. Default and static methods do not count. The annotation is optional, but it
      makes the compiler reject the interface if someone later adds a second abstract method.
difficulty: medium
tags: [oop]
order: 3
answer: >-
  An interface defines a contract, and a class can implement many of them. Since Java 8 it can have default and static
  methods, and since Java 9 private helpers, but it still has no instance state or constructors. An abstract class is a
  partial implementation: it can hold fields, constructors and protected helpers, but a class can extend only one. I
  use interfaces for capabilities and API boundaries, and an abstract class when subclasses share state or a template
  algorithm. A sealed interface (Java 17) is for a closed set of known implementations, which a `switch` can then
  check exhaustively.
---

### Definition

| | Interface | Abstract class |
| --- | --- | --- |
| Inheritance | A class can implement many | A class can extend only one |
| State | Only `public static final` constants | Instance fields of any visibility |
| Constructors | No | Yes, called through `super(...)` |
| Method bodies | `default` and `static` (Java 8), `private` (Java 9) | Any concrete methods |
| Visibility of abstract methods | Always `public` | Any except `private` |
| Typical use | A capability or API contract (`Comparable`, `PaymentGateway`) | A shared base with state or a template method |

Default methods were added mainly to evolve interfaces without breaking existing implementations: `Collection.stream()` arrived in Java 8 as a default method, so every custom collection kept compiling.

**Sealed types** (Java 17) restrict who can extend or implement a type with `permits`. Each permitted subclass must be `final`, `sealed` or `non-sealed`, so the hierarchy is closed and the compiler knows every case.

### Real-life scenario

Notifications go out by email, SMS and push. Callers depend only on a `Notifier` interface. All three implementations need the same retry logic, so they extend an abstract `RetryingNotifier` that owns the retry count and the template method, and each subclass writes only `doSend()`.

### Example

```java title="Notifiers.java"
import java.util.List;

interface Notifier {
    void send(String to, String message);

    default void sendAll(List<String> recipients, String message) {
        recipients.forEach(to -> send(to, message));
    }
}

abstract class RetryingNotifier implements Notifier {
    private final int maxAttempts;

    protected RetryingNotifier(int maxAttempts) {
        this.maxAttempts = maxAttempts;
    }

    @Override
    public final void send(String to, String message) {
        for (int attempt = 1; ; attempt++) {
            try {
                doSend(to, message);
                return;
            } catch (RuntimeException e) {
                if (attempt == maxAttempts) throw e;
            }
        }
    }

    protected abstract void doSend(String to, String message);
}

final class SmsNotifier extends RetryingNotifier {
    SmsNotifier() {
        super(3);
    }

    @Override
    protected void doSend(String to, String message) {
        System.out.println("SMS to " + to + ": " + message);
    }
}
```

```java title="Vehicle.java"
sealed abstract class Vehicle permits Car, Truck {}

final class Car extends Vehicle {}

non-sealed class Truck extends Vehicle {}
```

`Car` closes its branch, while `non-sealed` reopens `Truck` so anyone can extend it.

### Pitfalls

- Turning an interface into a pseudo abstract class with lots of default methods. Defaults cannot hold state, and a big default surface makes every implementor inherit behaviour it may not want.
- Creating an abstract class just to share one helper method. A small collaborator or a static utility is simpler.
