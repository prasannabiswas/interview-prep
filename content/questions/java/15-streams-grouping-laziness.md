---
id: java-streams-grouping-laziness
title: Group a list of orders by customer and total their amounts with streams. Then tell me when that pipeline actually runs.
followUps:
  - q: What is the difference between `map` and `flatMap`?
    a: >-
      `map` turns each element into exactly one new element, so mapping orders to their line lists gives a
      `Stream<List<Line>>`. `flatMap` maps each element to a stream and flattens them into one, so
      `orders.stream().flatMap(o -> o.lines().stream())` gives a `Stream<Line>` of every line across all orders.
  - q: When does a parallel stream make things slower or wrong?
    a: >-
      Parallel streams split work across the shared `ForkJoinPool.commonPool()`. They lose on small inputs, on sources
      that split badly like `LinkedList` or `Stream.iterate`, on order-dependent operations like `limit` and
      `findFirst`, and on blocking I/O, which ties up the common pool for the whole JVM. They give wrong answers when
      lambdas mutate shared state such as an `ArrayList`. Use them only for large, CPU-bound, stateless work, and
      measure.
  - q: "`Collectors.toMap` threw `IllegalStateException: Duplicate key`. How do you fix it?"
    a: >-
      `toMap` fails when two elements map to the same key. Pass a merge function as the third argument, for example
      `toMap(Order::customerId, Order::amount, BigDecimal::add)` to sum the values, or `(a, b) -> a` to keep the first.
      If you want every value, use `groupingBy` instead.
difficulty: medium
tags: [functions, collections]
order: 15
answer: >-
  I would filter the orders I care about and collect with `groupingBy(Order::customerId, reducing(BigDecimal.ZERO,
  Order::amount, BigDecimal::add))`, or `summingDouble` if the amounts were doubles. A stream is a pipeline: a source,
  zero or more intermediate operations like `filter` and `map`, and one terminal operation like `collect`.
  Intermediate operations are lazy; they only describe the work, and nothing runs until the terminal operation is
  called. Then each element flows through the whole pipeline one at a time, and short-circuiting operations like
  `findFirst` or `limit` stop early. A stream can be consumed only once.
---

### Definition

| Kind | Examples | Lazy? |
| --- | --- | --- |
| Source | `list.stream()`, `Stream.of(...)`, `IntStream.range(...)`, `Files.lines(...)` | Not applicable |
| Intermediate | `filter`, `map`, `flatMap`, `sorted`, `distinct`, `peek`, `limit` | Yes, each returns a new stream |
| Terminal | `collect`, `toList`, `forEach`, `reduce`, `count`, `findFirst`, `anyMatch` | No, it runs the pipeline |

### Example

```java title="OrderTotals.java"
enum Status { PAID, CANCELLED }

record Order(String customerId, BigDecimal amount, Status status) {}

Map<String, BigDecimal> totalsByCustomer = orders.stream()
        .filter(o -> o.status() == Status.PAID)
        .collect(Collectors.groupingBy(
                Order::customerId,
                Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add)));

Map<String, Long> orderCounts = orders.stream()
        .collect(Collectors.groupingBy(Order::customerId, Collectors.counting()));

List<String> topFive = totalsByCustomer.entrySet().stream()
        .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
        .limit(5)
        .map(Map.Entry::getKey)
        .toList();
```

### Laziness in action

```java title="LazyDemo.java"
Stream<String> names = Stream.of("asha", "ravi", "meera")
        .filter(n -> {
            System.out.println("filter " + n);
            return n.length() > 3;
        })
        .map(String::toUpperCase);

System.out.println("nothing printed yet");
System.out.println(names.findFirst().orElseThrow());
```

This prints `nothing printed yet`, then `filter asha`, then `ASHA`. The filter never sees `ravi` or `meera`, because `findFirst` stops as soon as one element makes it through.

### Real-life scenario

A sales dashboard needed revenue per customer, order counts and the top five customers. The old code used three nested loops and a hand-maintained `HashMap`. The stream version above is shorter, has no mutable state and reads like the requirement.

### Pitfalls

- Reusing a stream. A second terminal operation throws `IllegalStateException: stream has already been operated upon or closed`.
- Side effects inside `map`, `filter` or `peek`. They may run fewer times than you expect, or out of order in parallel streams.
- `Stream.toList()` (Java 16) returns an unmodifiable list, while `Collectors.toList()` makes no promise either way. Do not mix them up when a caller later calls `add`.
- Forcing a stream where a loop is clearer, such as complex control flow or code that throws checked exceptions.
