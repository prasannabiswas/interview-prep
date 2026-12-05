---
id: javascript-currying
title: How would you explain currying, and where does turning `f(a, b)` into `f(a)(b)` pay off in real code?
alsoAsked: What is currying?
followUps:
  - q: How would you write a generic `curry(fn)` that works for any number of arguments?
    a: >-
      Return a function that collects arguments; once it has at least `fn.length` of them, call `fn` with all of them,
      otherwise return another function that keeps collecting. The gotcha is `fn.length`: it ignores rest parameters and
      every parameter from the first default value onwards, so variadic functions need the arity passed in explicitly.
  - q: How is currying different from partial application?
    a: >-
      Currying turns an n-argument function into a chain of one-argument functions. Partial application fixes some
      arguments now and returns a function that takes the rest in one go, which is what `fn.bind(null, 0.18)` does. Most
      currying in app code, like creating `indiaGST`, is really about fixing the first argument, so people often use the
      two terms loosely.
  - q: How would you implement `sum(1)(2)(3)()` so it returns `6`?
    a: >-
      Make `sum` return a function that keeps a running total in a closure: called with a number, it returns a new
      function carrying the updated total; called with no argument, it returns the total. Some interviewers want it to
      work without the final `()`, which you can do by overriding `valueOf` or `toString`, but the explicit empty call
      is clearer.
difficulty: medium
tags: [functions]
order: 13
answer: >-
  Currying means transforming a function with multiple arguments into a sequence of functions, each taking one
  argument, so `add(5, 10)` becomes `curriedAdd(5)(10)`. It is useful for reusable configuration: for example, a fixed
  tax rate can be passed once to create an `indiaGST` function instead of passing the tax every time.
---

### Definition

Currying means transforming a function with multiple arguments into a sequence of functions, each taking one argument.

Normal function:

```ts
function add(a: number, b: number): number {
  return a + b;
}
```

Curried function:

```ts
function curriedAdd(a: number): (b: number) => number {
  return function (b: number): number {
    return a + b;
  };
}

console.log(curriedAdd(5)(10)); // 15
```

### Real-life scenario

Suppose tax is fixed for a country. Instead of passing tax every time, you create a reusable function.

```ts
function calculatePriceWithTax(taxRate: number) {
  return function (price: number): number {
    return price + price * taxRate;
  };
}

const indiaGST = calculatePriceWithTax(0.18);

console.log(indiaGST(1000)); // 1180
console.log(indiaGST(500)); // 590
```

Currying is useful for reusable configuration.
