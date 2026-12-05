---
id: java-equals-vs-double-equals
title: "`Integer a = 127, b = 127` compares equal with `==`, but with 128 it doesn't. What is going on?"
followUps:
  - q: Why did a `==` check on entity ids pass every test but fail in production?
    a: >-
      The ids were `Long` objects, and test data used small ids like 1 or 42, which come from the `Long` cache, so `==`
      happened to compare the same object. Real ids above 127 are separate objects, so `==` returned false for equal
      values. Compare wrappers with `equals` or `Objects.equals`, or unbox to `long` first.
  - q: What does `Long.valueOf(1).equals(1)` return?
    a: >-
      `false`. The argument `1` is autoboxed to an `Integer`, and `Long.equals` returns true only for another `Long` with
      the same value. Different wrapper types are never equal through `equals`, so write the literal as `1L`.
  - q: Can autoboxing throw a `NullPointerException`?
    a: >-
      Yes. Unboxing a null wrapper calls a method on null, for example `int count = map.get(key)` when the key is
      missing, or `x == 0` when `Integer x` is null. Use `getOrDefault`, check for null, or keep primitives where a
      missing value is not meaningful.
difficulty: medium
tags: [operators, objects]
order: 6
answer: >-
  For objects, `==` compares references (is this the same object?) while `equals` compares values as the class defines
  them. Autoboxing `127` calls `Integer.valueOf`, which returns cached objects for -128 to 127, so both variables point
  to the same cached `Integer` and `==` is true. `128` is outside the cache, so each boxing creates a new object and
  `==` is false even though `equals` is true. My rule is simple: `==` for primitives and enums, and `equals` (or
  `Objects.equals` when nulls are possible) for every other object, including wrappers and strings.
---

### Definition

| | `==` | `equals()` |
| --- | --- | --- |
| Primitives | Compares values | Not applicable |
| Objects | Are both references the same object? | Logical equality as the class defines it (`Object`'s default is `==`) |
| Can be customised | No | Yes, by overriding |
| Null handling | Safe | `a.equals(b)` throws if `a` is null; `Objects.equals(a, b)` is null-safe |

### The wrapper caches

Autoboxing compiles to `Integer.valueOf(int)`, and the language spec requires boxing of values from -128 to 127 to return the same object. Other caches:

| Type | Cached range |
| --- | --- |
| `Integer` | -128 to 127 (upper bound can be raised with `-XX:AutoBoxCacheMax`) |
| `Long`, `Short`, `Byte` | -128 to 127 |
| `Character` | 0 to 127 |
| `Boolean` | `TRUE` and `FALSE` |
| `Float`, `Double` | No cache |

### Example

```java title="IntegerCacheDemo.java"
Integer a = 127, b = 127;
Integer c = 128, d = 128;

System.out.println(a == b);       // true: both come from the cache
System.out.println(c == d);       // false: two different Integer objects
System.out.println(c.equals(d));  // true: same value
System.out.println(c == 128);     // true: c is unboxed, so this compares primitives
```

### Real-life scenario

An order service compared `Integer` quantities with `==` to detect a change. It worked in QA, where quantities were small, and silently failed for bulk orders of 500 units, because those boxes were different objects. Switching to `Objects.equals` fixed it, and a static analysis rule now flags `==` on wrapper types.

### Pitfalls

- `new Integer(5)` bypasses the cache. The wrapper constructors are deprecated for removal; use `valueOf` or autoboxing.
- Enums are the safe exception: each constant is a single instance, so `==` is correct and null-safe.
- Strings have the same trap: `==` often "works" for literals because of the string pool.
