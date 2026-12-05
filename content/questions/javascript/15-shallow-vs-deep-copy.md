---
id: javascript-shallow-vs-deep-copy
title: You copy a user with `{ ...user }`, change `copy.address.city`, and the original changes too. Why, and how do you get a real copy?
alsoAsked: Difference between shallow copy and deep copy
followUps:
  - q: What can't `structuredClone` copy?
    a: >-
      It throws a `DataCloneError` for functions, DOM nodes and `Symbol` values, and class instances come back as plain
      objects without their prototype, so their methods are gone. It does handle `Date`, `Map`, `Set`, typed arrays and
      circular references, which makes it far safer than the JSON trick.
  - q: Why not just use `JSON.parse(JSON.stringify(obj))`?
    a: >-
      It quietly changes your data. `Date` objects become strings, `undefined` values and functions are dropped, `Map`
      and `Set` become `{}`, and `NaN` and `Infinity` become `null`. It also throws on circular references, so it only
      suits plain JSON-shaped data.
  - q: In a React state update, do you deep clone before changing a nested field?
    a: >-
      Usually not. Copy only the path you change, as in `{ ...user, address: { ...user.address, city: 'Delhi' } }`, and
      keep sharing everything else. React compares by reference, so a deep clone gives unchanged parts new references
      too, which wastes work and re-renders memoized children. Immer automates this pattern.
difficulty: medium
tags: [objects, senior]
order: 15
answer: >-
  A shallow copy copies only top-level values, so nested objects still share references; the spread operator
  `{ ...user }` is a shallow copy. A deep copy creates independent copies of nested objects too, for example with
  `structuredClone`.
---

### Shallow copy

A shallow copy copies only the first level. Nested objects still share reference.

```ts
const user = {
  name: "Surya",
  address: {
    city: "Kolkata",
  },
};

const copy = { ...user };

copy.address.city = "Delhi";

console.log(user.address.city); // Delhi
```

The nested `address` object is shared.

### Deep copy

A deep copy copies nested objects also.

```ts
const user2 = {
  name: "Surya",
  address: {
    city: "Kolkata",
  },
};

const deepCopy = structuredClone(user2);

deepCopy.address.city = "Delhi";

console.log(user2.address.city); // Kolkata
```

### Real-life scenario

Shallow copy is like photocopying a folder cover but keeping the same papers inside.

Deep copy is like photocopying the folder and every paper inside it.
