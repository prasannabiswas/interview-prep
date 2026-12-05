---
id: java-optional-dos-and-donts
title: A colleague returns `Optional` from every getter and also takes it as a method parameter. What would you push back on?
followUps:
  - q: What is the difference between `orElse` and `orElseGet`?
    a: >-
      `orElse(value)` always evaluates its argument, even when the `Optional` has a value, because it is an ordinary
      method argument. `orElseGet(supplier)` calls the supplier only when the `Optional` is empty. So
      `orElse(loadDefaultFromDb())` hits the database every time; use `orElseGet(this::loadDefaultFromDb)`.
  - q: Why shouldn't you use `Optional` as a field in an entity or DTO?
    a: >-
      `Optional` is not `Serializable`, JPA cannot map it as a column, and Jackson needs an extra module to handle it. It
      also adds an object per field. Keep the field nullable and return `Optional.ofNullable(field)` from the getter if
      callers benefit from it.
  - q: What's wrong with calling `isPresent()` and then `get()`?
    a: >-
      Nothing unsafe, but it is a null check with extra steps, and it invites someone to call `get()` without the check.
      Prefer `map`, `filter`, `ifPresentOrElse` or `orElseThrow()`. Since Java 10 the no-argument `orElseThrow()` is the
      clearer name for `get()`.
difficulty: medium
tags: [functions, objects]
order: 16
answer: >-
  `Optional` was designed as a return type for methods that may legitimately have no result, like `findById`, so the
  caller is forced to deal with absence. I would push back on using it for fields, method parameters and collections:
  a parameter can still be passed `null`, so it adds no safety and makes every call site wrap values; fields are not
  serializable and cost an extra object; and a missing collection should simply be an empty one. Getters for values
  that are always present should return the value itself. When I do get an `Optional`, I use `map`, `filter`,
  `orElseGet` and `orElseThrow` rather than `isPresent()` plus `get()`.
---

### Dos and don'ts

| Do | Don't |
| --- | --- |
| Return `Optional<T>` from lookups that may find nothing | Use it for fields, parameters or collection elements |
| `Optional.ofNullable(maybeNull)` | `Optional.of(maybeNull)`, which throws if the value is null |
| `map`, `flatMap` and `filter` to transform | `isPresent()` followed by `get()` |
| `orElseGet(supplier)` for expensive defaults | `orElse(expensiveCall())` |
| `orElseThrow(() -> new CustomerNotFoundException(id))` | `get()` with no check |
| Return `List.of()` when there are no results | `Optional<List<T>>` |
| `OptionalInt`, `OptionalLong`, `OptionalDouble` for primitives | `Optional<Integer>` in hot paths |
| Always return an `Optional` from an `Optional` method | Return `null` from a method declared to return `Optional` |

### Example

```java title="CustomerService.java"
public String shippingCity(long customerId) {
    return customerRepository.findById(customerId)
            .map(Customer::defaultAddress)
            .map(Address::city)
            .orElse("Not set");
}

public Customer getCustomer(long id) {
    return customerRepository.findById(id)
            .orElseThrow(() -> new CustomerNotFoundException(id));
}
```

If `defaultAddress()` returns `null`, `map` simply produces an empty `Optional`, so the chain never throws a `NullPointerException`. `orElse("Not set")` is fine here because the default is a constant.

### Real-life scenario

Spring Data's `findById` returns `Optional<T>`. Service methods map it straight to a domain exception with `orElseThrow`, and a `@RestControllerAdvice` turns that exception into a 404. No null checks are scattered through the code, and no caller can forget the "not found" case.

### Pitfalls

- `Optional<Optional<T>>` from using `map` with a function that already returns an `Optional`. Use `flatMap`.
- Serialising DTOs with `Optional` fields without the Jackson `jdk8` module (Spring Boot registers it, plain Jackson does not).
