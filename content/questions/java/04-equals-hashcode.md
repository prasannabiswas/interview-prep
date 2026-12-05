---
id: java-equals-hashcode
title: Two `Employee` objects with the same id both end up in your `HashSet`. What's wrong, and what is the `equals`/`hashCode` contract?
followUps:
  - q: Is a `hashCode()` that always returns 42 legal? Is it a good idea?
    a: >-
      It is legal, because equal objects still get equal hash codes, so the contract holds. It is terrible for
      performance: every entry lands in one bucket, so lookups degrade from O(1) to a list scan, or to O(log n) once the
      bucket is treeified and the keys are `Comparable`.
  - q: Why are mutable fields dangerous in `equals` and `hashCode`?
    a: >-
      If you change a field after the object is in a `HashSet` or used as a `HashMap` key, its hash changes but it stays
      in the old bucket. `contains()` and `get()` then look in the new bucket and miss it, and `remove()` cannot find it
      either, which looks like a memory leak. Base equality on immutable fields such as an id.
  - q: Should `equals` use `instanceof` or `getClass()`?
    a: >-
      `getClass()` treats only objects of exactly the same class as equal, which keeps `equals` symmetric when subclasses
      add fields. `instanceof` lets a subclass equal its parent, which is fine for final classes or when subclasses do
      not change equality. JPA entities usually need `instanceof`, because Hibernate proxies are subclasses of the
      entity.
difficulty: medium
tags: [objects, collections]
order: 4
answer: >-
  The class almost certainly overrides `equals` but not `hashCode`. A `HashSet` first uses `hashCode()` to pick a
  bucket and only calls `equals` on entries in that bucket, so two "equal" employees with different identity hash codes
  land in different buckets and are never compared. The contract is: if `a.equals(b)` then `a.hashCode() ==
  b.hashCode()`; unequal objects may share a hash code; and `equals` must be reflexive, symmetric, transitive,
  consistent and return false for `null`. The fix is to override both from the same fields, or use a record, which
  generates them.
---

### Definition

`Object.equals` compares identity (`==`) and `Object.hashCode` returns an identity-based number, so two separately created objects are never equal by default. Hash-based collections (`HashMap`, `HashSet`, `ConcurrentHashMap`) use both methods:

1. `hashCode()` picks the bucket.
2. Inside that bucket, entries are compared by hash first, then by `equals`.
3. If nothing matches, the element is added as new.

If equal objects can have different hash codes, step 1 sends them to different buckets and step 2 never runs.

### Real-life scenario

An HR sync merges employees from two feeds into a `Set<Employee>` to de-duplicate them. `Employee` overrides `equals` by id, but someone forgot `hashCode`. The set keeps both copies, the payroll export lists the person twice, and unit tests that only called `equals` directly all passed.

### Example

```java title="Employee.java (broken)"
class Employee {
    private final int id;
    private final String name;

    Employee(int id, String name) {
        this.id = id;
        this.name = name;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Employee other && id == other.id;
    }
}

Set<Employee> staff = new HashSet<>();
staff.add(new Employee(7, "Asha"));
staff.add(new Employee(7, "Asha"));
System.out.println(staff.size()); // 2
```

```java title="Employee.java (fixed)"
@Override
public int hashCode() {
    return Integer.hashCode(id);
}
```

For several fields use `Objects.hash(a, b, c)`. A record such as `record Employee(int id, String name) {}` generates both methods, but from **all** components, so two records with the same id and different names are not equal. Write them yourself if equality should be by id only.

### Pitfalls

- Writing `equals(Employee other)` instead of `equals(Object o)`. That overloads rather than overrides, and collections never call it. `@Override` catches this at compile time.
- Using mutable fields in `hashCode` for objects stored in hash collections.
- Including lazily loaded JPA associations in `equals` or `hashCode`, which triggers queries or `LazyInitializationException`.
