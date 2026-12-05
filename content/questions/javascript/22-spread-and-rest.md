---
id: javascript-spread-and-rest
title: Both spread and rest use `...`. How do you tell them apart in a line of code, and where would you use each?
alsoAsked: What are spread and rest operators?
followUps:
  - q: Does object spread make a deep copy?
    a: >-
      No, it is shallow. Nested objects and arrays are still shared, so changing `updatedUser.address.city` also changes
      the original. It also copies only own enumerable properties, so the prototype is dropped and getters are run and
      stored as plain values.
  - q: Is `Math.max(...prices)` safe for any array?
    a: >-
      Not for very large arrays. Spreading into a call passes every item as a separate argument, and engines limit how
      many arguments a call can take, so arrays with hundreds of thousands of items can throw a `RangeError`. For big
      data use a loop or `reduce`.
  - q: Why use rest parameters instead of the `arguments` object?
    a: >-
      Rest gives you a real array, so `reduce`, `map` and the other array methods work directly, and it works in arrow
      functions, which have no `arguments`. It must be the last parameter, which keeps the signature readable, as in
      `function log(level, ...messages)`.
difficulty: easy
tags: [operators, arrays, objects]
order: 22
answer: >-
  Both use `...`, but their purpose is different. Spread expands values, for example to add items to a copy of an array
  or to update a user profile without mutating the original object. Rest collects multiple values, for example a cart
  total function that accepts any number of product prices.
---

### Definition

Both use `...`, but their purpose is different.

### Spread

Spread expands values.

```ts
const numbers = [1, 2, 3];
const newNumbers = [...numbers, 4, 5];

console.log(newNumbers); // [1, 2, 3, 4, 5]
```

Object spread:

```ts
const user = {
  name: "Surya",
  age: 25,
};

const updatedUser = {
  ...user,
  age: 26,
};
```

#### Real-life scenario

Updating a user profile without mutating the original object.

### Rest

Rest collects multiple values.

```ts
function sum(...numbers: number[]): number {
  return numbers.reduce((total, num) => total + num, 0);
}

console.log(sum(1, 2, 3)); // 6
```

#### Real-life scenario

A cart total function can accept any number of product prices.
