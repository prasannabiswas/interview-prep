---
id: javascript-map-filter-reduce-foreach
title: Given a cart of items, when would you use `map`, `filter`, `reduce` or `forEach`, and which of them return a new array?
alsoAsked: Difference between map, filter, reduce, and forEach
followUps:
  - q: You call an API inside `forEach` with an `async` callback. Why doesn't the next line wait?
    a: >-
      `forEach` ignores the promises its callback returns, so it finishes immediately, the next line runs while requests
      are still pending, and their errors go unhandled. Use `for...of` with `await` for sequential work, or `await
      Promise.all(items.map(async (item) => saveItem(item)))` for parallel work.
  - q: How do you stop a `forEach` early?
    a: >-
      You can't, short of throwing; `return` inside the callback only skips to the next item. Use a `for...of` loop with
      `break`, or `some`, `every` or `find`, which stop as soon as they have their answer.
  - q: What goes wrong when you call `reduce` on an empty array?
    a: >-
      Without an initial value it throws a `TypeError` ("Reduce of empty array with no initial value"), so always pass
      one, like the `0` in the cart total. For grouping, ES2024's `Object.groupBy(items, (item) => item.category)` is
      now clearer than a hand-written `reduce`.
difficulty: easy
tags: [arrays, functions]
order: 25
answer: >-
  `map` transforms every item and returns a new array. `filter` returns a new array with the items that match a
  condition. `reduce` converts an array into a single value, such as a total. `forEach` runs logic for each item but
  does not return a new array, so it is used for side effects like logging.
---

### `map`

Transforms every item and returns a new array.

```ts
const prices = [100, 200, 300];

const withTax = prices.map((price) => price * 1.18);

console.log(withTax);
```

Use when you want a changed version of every item.

### `filter`

Returns items that match a condition.

```ts
const users = [
  { name: "A", active: true },
  { name: "B", active: false },
];

const activeUsers = users.filter((user) => user.active);
```

Use when you want to remove unwanted items.

### `reduce`

Converts an array into a single value.

```ts
const cart = [100, 200, 300];

const total = cart.reduce((sum, price) => sum + price, 0);

console.log(total); // 600
```

Use for totals, grouping, counting, object building.

### `forEach`

Runs logic for each item but does not return a new array.

```ts
const names = ["A", "B", "C"];

names.forEach((name) => {
  console.log(name);
});
```

Use for side effects like logging or calling a function.
