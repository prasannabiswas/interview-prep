---
id: javascript-optional-chaining
title: Your app crashes with "Cannot read properties of undefined" when a profile has no address. How would optional chaining help?
alsoAsked: What is optional chaining?
followUps:
  - q: Does `user.profile?.address.city` fully protect you?
    a: >-
      No. `?.` only guards the value right before it. If `profile` exists but `address` is missing, `.city` still
      throws, so you need `?.` at every level that can be missing. Once a `?.` does hit `null` or `undefined`, the rest
      of that chain is skipped and the whole expression is `undefined`.
  - q: How do you safely call a method or read a dynamic key that might not exist?
    a: >-
      Use `obj.onSuccess?.()`, which calls the function only if it is not `null` or `undefined`; it still throws if the
      property exists but is not a function. For indexes and dynamic keys write `list?.[0]` or `obj?.[key]`. Optional
      chaining cannot appear on the left of an assignment, so `user?.name = 'A'` is a syntax error.
  - q: Can overusing `?.` be a problem?
    a: >-
      Yes. Sprinkling it everywhere hides bugs: a field that should always exist silently becomes `undefined`, and the
      UI shows blanks instead of failing loudly. Validate API responses at the boundary, for example with a schema, and
      use `?.` only where data is genuinely optional, usually paired with `??` for a fallback.
difficulty: easy
tags: [operators, objects]
order: 23
answer: >-
  Optional chaining `?.` safely accesses nested properties without throwing an error. If a nested value is missing, it
  returns `undefined` instead of crashing, which matters because API data may not always contain full profile details.
---

### Definition

Optional chaining `?.` safely accesses nested properties without throwing an error.

```ts
type User = {
  profile?: {
    address?: {
      city?: string;
    };
  };
};

const user: User = {};

console.log(user.profile?.address?.city); // undefined
```

Without optional chaining:

```ts
// user.profile.address.city // Error
```

### Real-life scenario

API data may not always contain full profile details. Optional chaining prevents your app from crashing.
