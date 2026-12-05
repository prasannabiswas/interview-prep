---
id: java-comparable-vs-comparator
title: You need employees sorted by salary on one screen and by name on another. Do you use `Comparable` or `Comparator`, and why?
followUps:
  - q: Why is `return a.getAge() - b.getAge();` a risky `compare` implementation?
    a: >-
      Subtraction can overflow for large or negative values, flipping the sign and producing the wrong order, which can
      even make a sort throw "Comparison method violates its general contract!". Use `Integer.compare(a, b)` or
      `Comparator.comparingInt(...)`, which never overflow.
  - q: You put employees in a `TreeSet` ordered by salary and two of them disappeared. Why?
    a: >-
      `TreeSet` and `TreeMap` use `compareTo` or the comparator, not `equals`, to decide whether two elements are the
      same. Two different employees with the same salary compare as 0, so the second is treated as a duplicate and
      dropped. Add a tie-breaker such as `.thenComparing(Employee::id)` so the ordering is consistent with `equals`.
  - q: Is `List.sort` stable?
    a: >-
      Yes. Sorting objects uses TimSort, which is stable, so elements that compare equal keep their original relative
      order. That is why sorting by name and then sorting by department gives names in order within each department.
difficulty: easy
tags: [collections, functions]
order: 11
answer: >-
  `Comparable` gives a class one natural order through `compareTo`, written inside the class, the way `String` sorts
  alphabetically and `LocalDate` chronologically. `Comparator` is a separate object that defines an ordering from the
  outside, so you can have as many as you need and can sort classes you do not own. Employees have no single natural
  order, so I would use comparators: `Comparator.comparing(Employee::salary).reversed()` on one screen and
  `Comparator.comparing(Employee::name)` on the other, with `thenComparing` for tie-breaks.
---

### Definition

| | `Comparable<T>` | `Comparator<T>` |
| --- | --- | --- |
| Package | `java.lang` | `java.util` |
| Method | `int compareTo(T other)` | `int compare(T a, T b)` |
| Lives | Inside the class | Outside: a lambda, method reference or separate class |
| Number of orders | One natural order | As many as you like |
| Used by | `Collections.sort(list)`, `TreeSet`, `TreeMap` with no comparator | `list.sort(cmp)`, `stream.sorted(cmp)`, `new TreeSet<>(cmp)` |

Both return a negative number, zero or a positive number for less than, equal and greater than.

### Example

```java title="EmployeeSorting.java"
record Employee(long id, String name, String department, BigDecimal salary) {}

Comparator<Employee> bySalaryDesc = Comparator.comparing(Employee::salary)
        .reversed()
        .thenComparing(Employee::name);

Comparator<Employee> byName = Comparator.comparing(Employee::name, String.CASE_INSENSITIVE_ORDER)
        .thenComparingLong(Employee::id);

List<Employee> payroll = new ArrayList<>(employees);
payroll.sort(bySalaryDesc);
```

A natural order belongs on types with one obvious ordering, such as a version number:

```java title="Version.java"
record Version(int major, int minor) implements Comparable<Version> {
    private static final Comparator<Version> ORDER =
            Comparator.comparingInt(Version::major).thenComparingInt(Version::minor);

    @Override
    public int compareTo(Version other) {
        return ORDER.compare(this, other);
    }
}
```

### Real-life scenario

An HR dashboard sorts the same employee list by salary for finance, by name for the directory and by joining date for the anniversary widget. Three comparators, no change to `Employee`. Sorting by a nullable field uses `Comparator.nullsLast(Comparator.naturalOrder())`.

### Pitfalls

- `Comparator.comparing(e -> e.salary()).reversed()` does not compile: the lambda's type cannot be inferred through the chained call. Use a method reference or declare the type, `(Employee e) -> e.salary()`.
- A comparator that returns 0 for distinct objects silently de-duplicates them in a `TreeSet` or `TreeMap`.
