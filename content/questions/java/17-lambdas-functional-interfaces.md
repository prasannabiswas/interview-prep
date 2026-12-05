---
id: java-lambdas-functional-interfaces
title: Why does the compiler reject a lambda that changes a local variable, and how do functional interfaces and method references fit together?
followUps:
  - q: How is a lambda different from an anonymous inner class?
    a: >-
      Inside a lambda `this` means the enclosing instance, while in an anonymous class it means the anonymous object. A
      lambda cannot have its own fields or implement an interface with more than one abstract method. Lambdas are linked
      at first use through `invokedynamic` and `LambdaMetafactory`, so the compiler does not generate a separate
      `.class` file for each one the way it does for anonymous classes.
  - q: How do you count something inside a `forEach` lambda if locals must be effectively final?
    a: >-
      Usually you should not: use a terminal operation like `count()`, `sum()` or a collector instead of mutating outside
      state. If you really need a mutable holder, an `AtomicInteger` works because the reference itself stays final, and
      unlike a one-element array it is also safe in a parallel stream.
  - q: Name the four kinds of method reference.
    a: >-
      A static method (`Integer::parseInt`), an instance method of a particular object (`System.out::println`), an
      instance method of an arbitrary object of a type (`String::toUpperCase`), and a constructor (`ArrayList::new`).
      In the third kind the first argument becomes the receiver, so `String::toUpperCase` behaves like
      `s -> s.toUpperCase()`.
difficulty: medium
tags: [functions]
order: 17
answer: >-
  A functional interface has exactly one abstract method, like `Runnable`, `Comparator` or `Function<T, R>`, and a
  lambda is a compact implementation of that method; the target type decides what the lambda means. A lambda can use
  local variables only if they are final or effectively final, because it captures their values, not the variables
  themselves, and may run later or on another thread. Allowing changes would mean confusing stale copies or data races
  on stack variables. A method reference like `Order::isPaid` is shorthand for a lambda that only calls an existing
  method. `java.util.function` covers most needs with `Function`, `Predicate`, `Consumer` and `Supplier` and their
  `Bi` and primitive variants.
---

### Definition

| Interface | Abstract method | Shape | Example |
| --- | --- | --- | --- |
| `Supplier<T>` | `T get()` | () → T | `UUID::randomUUID` |
| `Consumer<T>` | `void accept(T t)` | T → nothing | `System.out::println` |
| `Function<T, R>` | `R apply(T t)` | T → R | `Order::total` |
| `Predicate<T>` | `boolean test(T t)` | T → boolean | `Order::isPaid` |
| `UnaryOperator<T>` | `T apply(T t)` | T → T | `String::trim` |
| `BinaryOperator<T>` | `T apply(T a, T b)` | (T, T) → T | `BigDecimal::add` |
| `BiFunction<T, U, R>` | `R apply(T t, U u)` | (T, U) → R | `(price, qty) -> price.multiply(qty)` |

Primitive variants such as `IntPredicate` and `ToLongFunction<T>` avoid boxing in hot paths. Interfaces like `Predicate` also have default methods for composition: `and`, `or`, `negate`, and `Function.andThen`.

### Example

```java title="DiscountRules.java"
@FunctionalInterface
interface DiscountRule {
    BigDecimal discountFor(Order order);
}

DiscountRule festive = order -> order.total().multiply(new BigDecimal("0.10"));
DiscountRule loyalty = order -> order.customerYears() >= 3 ? new BigDecimal("50") : BigDecimal.ZERO;

Predicate<Order> isPaid = Order::isPaid;
Predicate<Order> isLarge = o -> o.total().compareTo(new BigDecimal("10000")) > 0;

List<Order> vipOrders = orders.stream()
        .filter(isPaid.and(isLarge))
        .toList();
```

### Why effectively final

```java title="Capture.java"
int count = 0;
orders.forEach(o -> count++);
// error: local variables referenced from a lambda expression must be final or effectively final

long paid = orders.stream().filter(Order::isPaid).count();
```

Local variables live on the calling thread's stack and disappear when the method returns, while the lambda may outlive it or run on another thread. Java copies the value into the lambda, so the rule keeps the copy and the original from ever disagreeing. Instance fields have no such restriction because the lambda captures `this`, not a copy of the field.

### Real-life scenario

A pricing engine had a 300-line `if`/`else` chain of discount rules. Each rule became a small `DiscountRule` lambda registered in a list, so adding a campaign became one line, and each rule could be unit tested on its own.

### Pitfalls

- Checked exceptions: `Function.apply` declares none, so a lambda calling a method that throws `IOException` will not compile without wrapping.
- Long multi-line lambdas. Once a lambda needs a comment, extract a named method and use a method reference.
