---
id: javascript-nullish-coalescing
title: A product with stock `0` shows the default value instead. Why does `stock || 10` do that, and how does `??` fix it?
alsoAsked: What is nullish coalescing?
followUps:
  - q: Can you mix `??` with `||` or `&&` in one expression?
    a: >-
      Not without parentheses. `a || b ?? c` is a `SyntaxError`, so you must write `(a || b) ?? c` or `a || (b ?? c)`.
      The language forces this on purpose, because the intended precedence would otherwise be easy to misread.
  - q: What does `??=` do?
    a: >-
      It assigns only when the current value is `null` or `undefined`, so `options.retries ??= 3` keeps an explicit `0`.
      Its siblings are `||=`, which assigns when the value is falsy, and `&&=`, which assigns when it is truthy. All
      three short-circuit, so the right side is not evaluated when no assignment happens.
  - q: A text input's empty value is `''`. Should its fallback use `??` or `||`?
    a: >-
      That depends on whether an empty string means "not provided" in your form. `name ?? 'Guest'` keeps `''`, so the UI
      shows a blank name, while `name || 'Guest'` treats `''` as missing. Choose deliberately: `??` is right only when
      `''`, `0` and `false` are real values.
difficulty: easy
tags: [operators]
order: 24
answer: >-
  Nullish coalescing `??` gives a default value only when the left side is `null` or `undefined`. Unlike `||`, it keeps
  valid falsy values: `0 || 10` gives `10`, but `0 ?? 10` gives `0`. Use `??` when `0`, `false`, or empty string are
  valid values, like a product stock of `0`.
---

### Definition

Nullish coalescing `??` gives a default value only when the left side is `null` or `undefined`.

```ts
const username: string | null = null;

const displayName = username ?? "Guest";

console.log(displayName); // Guest
```

### Difference from `||`

```ts
const count = 0;

console.log(count || 10); // 10
console.log(count ?? 10); // 0
```

### Real-life scenario

If product stock is `0`, it is a valid value. You should not replace it with a default number.

Use `??` when `0`, `false`, or empty string are valid values.
