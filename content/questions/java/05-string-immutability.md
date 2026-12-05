---
id: java-string-immutability
title: Why is `String` immutable, how does the string pool work, and when do you reach for `StringBuilder` over `StringBuffer`?
followUps:
  - q: How many objects does `new String("hello")` create?
    a: >-
      Up to two. The literal `"hello"` goes into the string pool when that constant is first resolved, unless it is
      already there, and `new` always creates a separate `String` object on the heap. That is why
      `new String("hello") == "hello"` is `false`, and why wrapping a literal in `new String(...)` is pointless.
  - q: Why are passwords often handled as `char[]` instead of `String`?
    a: >-
      A `String` cannot be wiped: it stays in memory until it is garbage collected and can show up in a heap dump. A
      `char[]` can be overwritten with `Arrays.fill(password, '\0')` as soon as you are done. That is why
      `Console.readPassword()` and the `KeyStore` APIs use `char[]`.
  - q: Is using `+` to concatenate strings always slow?
    a: >-
      No. Within a single expression `javac` compiles `+` into an efficient call (`StringConcatFactory` through
      `invokedynamic` since Java 9), and constants like `"a" + "b"` are folded at compile time. The problem is `+=` in a
      loop: each iteration copies the whole string into a new object, which is O(n²), so use one `StringBuilder` there.
difficulty: easy
tags: [strings, memory]
order: 5
answer: >-
  A `String` cannot change after it is created; every "modifying" method returns a new string. That makes strings safe
  to share in the string pool, safe as `HashMap` keys because the hash code can be cached, thread-safe without locks,
  and safe for security-sensitive values like file paths and class names. String literals are interned in the pool on
  the heap, so identical literals point to the same object, while `new String(...)` always creates a new one. For
  building strings in a loop I use `StringBuilder`. `StringBuffer` does the same with synchronized methods, which is
  rarely needed and slower.
---

### Definition

`String` is a `final` class whose characters sit in a private final array. Since Java 9 that is a `byte[]` stored as Latin-1 or UTF-16 ("compact strings"), which roughly halves memory for ASCII-heavy text.

| Reason for immutability | Why it matters |
| --- | --- |
| String pool | Many references can share one object only if nobody can change it |
| Cached hash code | `hashCode()` is computed once, which makes strings fast `HashMap` keys |
| Security | A file path or URL cannot be changed after it has been validated |
| Thread safety | Strings can be shared across threads with no locking |

### The string pool

Literals and compile-time constants are interned: the JVM keeps one copy in the pool (on the heap since Java 7, previously in PermGen) and every identical literal points to it. `intern()` returns the pooled copy for any string.

```java title="StringPoolDemo.java"
String a = "java";
String b = "java";
String c = new String("java");

System.out.println(a == b);          // true: same pooled object
System.out.println(a == c);          // false: c is a separate heap object
System.out.println(a.equals(c));     // true: same characters
System.out.println(a == c.intern()); // true: intern() returns the pooled one
```

### String vs StringBuilder vs StringBuffer

| | `String` | `StringBuilder` | `StringBuffer` |
| --- | --- | --- | --- |
| Mutable | No | Yes | Yes |
| Thread-safe | Yes, because immutable | No | Yes, synchronized methods |
| Speed for repeated edits | New object per change | Fastest | Slower because of locking |
| Use it for | Values, keys, constants | Building text in one thread | Legacy code; almost never needed |

### Real-life scenario

A CSV export built each row with `report += line` and took seconds for 50,000 rows, because every iteration copied the whole report. One `StringBuilder` made it milliseconds.

```java title="CsvBuilder.java"
static String toCsv(List<String> values) {
    StringBuilder sb = new StringBuilder(values.size() * 16);
    for (int i = 0; i < values.size(); i++) {
        if (i > 0) sb.append(',');
        sb.append(values.get(i));
    }
    return sb.toString();
}
```

For simple joins, `String.join(",", values)` or `Collectors.joining(",")` is even shorter.

### Pitfalls

- Comparing strings with `==`. It may "work" for literals thanks to the pool and fail for strings read from a request or a database.
- Calling `name.trim();` or `name.toUpperCase();` without assigning the result. The original string is unchanged.
