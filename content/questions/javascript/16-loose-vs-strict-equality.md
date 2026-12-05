---
id: javascript-loose-vs-strict-equality
title: Why is `5 == '5'` true but `5 === '5'` false, and which one should production code use?
alsoAsked: Difference between == and ===
followUps:
  - q: Is there any case where you would still use `==`?
    a: >-
      The common one is `value == null`, which is true for both `null` and `undefined` and nothing else, so it is a
      compact "is missing" check. Many teams allow exactly that through ESLint's `eqeqeq` rule with the `null: 'ignore'`
      option and ban `==` everywhere else.
  - q: What do `NaN === NaN` and `null == 0` return?
    a: >-
      Both are `false`. `NaN` is not equal to anything, itself included, so check it with `Number.isNaN(x)`. `null` only
      loosely equals `undefined`, so `null == 0` is false, yet `null >= 0` is true because relational operators convert
      `null` to `0`.
  - q: How does `===` compare objects and arrays?
    a: >-
      By reference, not by content, so `{ a: 1 } === { a: 1 }` and `[] === []` are both `false`; two values are equal
      only if they point to the same object. Comparing contents needs a deep-equality helper. React's dependency arrays
      and `memo` rely on this reference check, using `Object.is`.
difficulty: easy
tags: [operators]
order: 16
answer: >-
  `==` compares values after type conversion, so `5 == "5"` is `true` because JavaScript converts `"5"` to the number
  `5`. `===` compares both value and type, so `5 === "5"` is `false`. In professional code, prefer `===`.
---

### `==`

Compares values after type conversion.

```js
console.log(5 == "5"); // true
```

JavaScript converts `"5"` to number `5`.

### `===`

Compares value and type both.

```js
console.log(5 === "5"); // false
```

### Real-life scenario

`==` says:

“Room number 101 and string '101' look same, so okay.”

`===` says:

“One is a number, one is text. Not same.”

In professional code, prefer `===`.
