---
id: java-generics-type-erasure
title: Why won't Java let you write `new T()` in a generic class, and what do `? extends` and `? super` actually buy you?
followUps:
  - q: If generic types are erased, how does Jackson's `TypeReference` know you want a `List<Order>`?
    a: >-
      Erasure removes type arguments from objects at run time, but class files still record the generic signatures of
      declarations, including a class's superclass. `new TypeReference<List<Order>>() {}` creates an anonymous subclass
      whose declared superclass is `TypeReference<List<Order>>`, and Jackson reads it with `getGenericSuperclass()`.
      Spring's `ParameterizedTypeReference` uses the same trick.
  - q: Why is `List<Integer>` not a subtype of `List<Number>` when `Integer[]` is a subtype of `Number[]`?
    a: >-
      Generics are invariant so the compiler can keep them type-safe: if a `List<Integer>` were a `List<Number>`, you
      could add a `Double` to a list of integers. Arrays are covariant and pay for it at run time with
      `ArrayStoreException`. Use `List<? extends Number>` when you only need to read numbers.
  - q: Why can't a class have two overloads taking `List<String>` and `List<Integer>`?
    a: >-
      After erasure both methods have the same signature, `process(List)`, so the compiler reports a name clash. Give
      them different names or different parameter types.
difficulty: hard
tags: [oop, collections]
order: 14
answer: >-
  Generics give compile-time type safety, but the type arguments are erased: after compilation `List<String>` is just
  `List`, and `T` becomes `Object` or its bound, with casts inserted by the compiler. Because `T` does not exist at run
  time, you cannot write `new T()` or `new T[n]`, test `instanceof T`, or use primitives as type arguments, so you pass
  a `Supplier<T>` or `Class<T>` instead. Wildcards deal with generics being invariant, and the rule is PECS, "producer
  extends, consumer super": `? extends T` when you only read `T`s out of a structure, `? super T` when you only put
  `T`s in. `Collections.copy(List<? super T> dest, List<? extends T> src)` is the textbook case.
---

### What erasure takes away

| You can't | Because | Do this instead |
| --- | --- | --- |
| `new T()` | There is no class for `T` at run time | Pass a `Supplier<T>` or `Class<T>` |
| `new T[n]` | Arrays need their element type at run time | Use `List<T>`, or `Array.newInstance(type, n)` with a cast |
| `obj instanceof List<String>` on an `Object` | Type arguments are gone | `obj instanceof List<?>`, then check the elements |
| `List<int>` | Type arguments must be reference types | `List<Integer>`, `IntStream` or `int[]` |
| A `static T` field | Statics are shared by every parameterisation | An instance field, or a generic method |

### Wildcards and PECS

| Declaration | Can read as | Can add | Use when |
| --- | --- | --- | --- |
| `List<Number>` | `Number` | `Number` | You read and write exactly this type |
| `List<? extends Number>` | `Number` | Nothing except `null` | The list **produces** values for you |
| `List<? super Integer>` | `Object` | `Integer` | The list **consumes** values you give it |

### Example

```java title="Pecs.java"
static double total(Collection<? extends Number> amounts) {
    double sum = 0;
    for (Number n : amounts) sum += n.doubleValue();
    return sum;
}

static void addDefaults(List<? super Integer> target) {
    target.add(0);
    target.add(100);
}

total(List.of(1, 2, 3));                 // List<Integer> works
total(List.of(1.5, 2.5));                // List<Double> works
addDefaults(new ArrayList<Number>());    // so does a list of a supertype
addDefaults(new ArrayList<Object>());
```

```java title="Factory.java"
class Pool<T> {
    private final Supplier<T> factory;
    private final Deque<T> free = new ArrayDeque<>();

    Pool(Supplier<T> factory) {
        this.factory = factory;
    }

    T borrow() {
        T item = free.poll();
        return item != null ? item : factory.get();
    }

    void giveBack(T item) {
        free.push(item);
    }
}

Pool<StringBuilder> builders = new Pool<>(StringBuilder::new);
```

The JDK uses PECS throughout, for example `static <T extends Comparable<? super T>> T max(Collection<? extends T> coll)`.

### Real-life scenario

A reporting utility took `List<Number>` and callers could not pass their `List<BigDecimal>` or `List<Long>`. Changing the parameter to `List<? extends Number>` accepted all of them without a single cast.

### Pitfalls

- Using raw types like `List` instead of `List<?>`. You lose type checking and get "unchecked" warnings that hide real problems.
- Suppressing unchecked warnings broadly. Keep `@SuppressWarnings("unchecked")` on the smallest scope and explain it.
