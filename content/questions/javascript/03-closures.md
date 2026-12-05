---
id: javascript-closures
title: How would you explain a closure to a junior developer, and where do closures show up in real code?
alsoAsked: Explain closures with an example
followUps:
  - q: What is a stale closure, and where does it bite in React?
    a: >-
      A closure keeps the variables from the render it was created in. If a `useEffect` with an empty dependency array
      starts `setInterval(() => setCount(count + 1), 1000)`, the callback sees the first `count` forever, so the counter
      sticks at 1. Fix it with the functional updater `setCount((c) => c + 1)`, correct dependencies, or a ref that
      holds the latest value.
  - q: Can closures cause memory leaks?
    a: >-
      Indirectly, yes. Anything a reachable function captures stays reachable, so a long-lived event listener, timer or
      cache entry that closes over a large array or a DOM node keeps it in memory. Removing the listener, clearing the
      timer or dropping the reference lets the garbage collector reclaim it.
  - q: Closures give you private state. What do modern classes offer instead?
    a: >-
      Variables inside a factory, like `count` in `createCounter`, can only be reached through the returned functions,
      so they are truly private, but every call creates new copies of those functions. Classes now have `#private`
      fields with the same guarantee, while their methods live once on the prototype and are shared by every instance.
difficulty: medium
tags: [scope, functions, senior]
order: 3
answer: >-
  A closure allows a function to access variables from its lexical scope even after the outer function has completed.
  For example, a counter function returned from `createCounter` keeps remembering `count` between calls. Closures are
  useful for private state, counters, memoization or caching, callbacks, and function factories.
---

### Definition

A closure happens when an inner function remembers variables from its outer function even after the outer function has finished execution.

### Example

```ts
function createCounter(): () => number {
  let count = 0;

  return function (): number {
    count++;
    return count;
  };
}

const counter = createCounter();

console.log(counter()); // 1
console.log(counter()); // 2
console.log(counter()); // 3
```

Here, the returned function still remembers `count`.

### Real-life scenario

Imagine a shopping cart. The cart remembers how many items are added, even if the function that created the cart is no longer running.

```ts
function createCart(): {
  addItem: () => void;
  getTotalItems: () => number;
} {
  let totalItems = 0;

  return {
    addItem() {
      totalItems++;
    },
    getTotalItems() {
      return totalItems;
    },
  };
}

const cart = createCart();

cart.addItem();
cart.addItem();

console.log(cart.getTotalItems()); // 2
```

Closures are useful for private variables, counters, caching, and function factories.
