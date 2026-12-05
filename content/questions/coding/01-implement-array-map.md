---
id: coding-implement-array-map
title: Write a polyfill `myMap` for `Array.prototype.map` that passes `(value, index, array)` to the callback and supports `thisArg`.
alsoAsked: Implement Array.prototype.map
followUps:
  - q: How does your `myMap` differ from the native `map` on a sparse array like `[1, , 3]`?
    a: >-
      Native `map` skips holes: it never calls the callback for them, and the result keeps a hole at the same index.
      The loop here visits every index up to `length - 1`, so it calls the callback with `undefined` for each hole. To
      match the spec, check `i in this` before calling the callback.
  - q: Why is it written with a `function` expression and not an arrow function?
    a: >-
      The method needs `this` to be the array it was called on, and an arrow function takes `this` from the
      surrounding scope instead. A regular `function` gets `this` from the call site, so `nums.myMap(fn)` sees `nums`.
      For the same reason, `thisArg` has no effect when the callback itself is an arrow function.
  - q: Would you add methods to `Array.prototype` in production code?
    a: >-
      Usually not. Built-in prototypes are shared by every script on the page, so a custom method can clash with a
      library or a future standard method, which is why the proposed `Array.prototype.flatten` was renamed `flat`. In
      real code, prefer a standalone helper or a vetted polyfill such as core-js.
difficulty: hard
tags: [implementation, arrays, objects, typescript]
order: 1
answer: >-
  My `myMap` loops over the array, calls the callback with `(value, index, array)` and the optional `thisArg`, and
  stores each return value in a new array, so the original array is not changed. It is O(n) time and O(n) extra space
  for the result. In TypeScript, `declare global` adds `myMap` to the `Array<T>` interface so every array gets the
  typed method.
---

### Implementation

```ts
export {};

declare global {
  interface Array<T> {
    myMap<U>(
      callback: (value: T, index: number, array: T[]) => U,
      thisArg?: unknown
    ): U[];
  }
}

Array.prototype.myMap = function <T, U>(
  this: T[],
  callback: (value: T, index: number, array: T[]) => U,
  thisArg?: unknown
): U[] {
  if (this == null) {
    throw new TypeError("Array.prototype.myMap called on null or undefined");
  }

  if (typeof callback !== "function") {
    throw new TypeError("Callback must be a function");
  }

  const result: U[] = [];

  for (let i = 0; i < this.length; i++) {
    result[i] = callback.call(thisArg, this[i], i, this);
  }

  return result;
};
```

### Usage

```ts
const nums = [1, 2, 3];

const doubled = nums.myMap((num) => num * 2);

console.log(doubled); // [2, 4, 6]
```

### Real-life scenario

If you have product prices and want to add GST to each price, `map` creates a new transformed list.
