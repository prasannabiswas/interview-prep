---
id: javascript-destructuring
title: An API returns a large user object and you only need `email` and `role`. How would you pull them out cleanly with destructuring?
alsoAsked: What is destructuring?
followUps:
  - q: How do default values behave if the API sends `null`?
    a: >-
      Defaults apply only when the value is `undefined`. So `const { role = 'viewer' } = apiUser` keeps `null` if the
      API sends `null`, and you need `role ?? 'viewer'` to cover both cases.
  - q: What happens if you destructure from `null` or a missing nested object?
    a: >-
      It throws a `TypeError`, for example "Cannot destructure property 'email' of 'undefined'", and a nested pattern
      like `{ profile: { city } }` throws the same way when `profile` is missing. Guard with a default such as `{
      profile: { city } = {} }`, and write function parameters as `({ page = 1 } = {})` so calling with no argument is
      safe.
  - q: How do you rename a field, or leave one out, while destructuring?
    a: >-
      Rename with a colon, as in `const { email: userEmail } = apiUser`. A rest element collects the remaining fields,
      so `const { password, ...safeUser } = user` gives you a copy without `password`, which is handy before logging or
      sending data to the client.
difficulty: easy
tags: [operators, objects, arrays]
order: 21
answer: >-
  Destructuring extracts values from arrays or objects into variables, for example `const { name, age } = user` or
  `const [x, y] = coordinates`. When an API returns a user object, destructuring helps take only the fields you need.
---

### Definition

Destructuring extracts values from arrays or objects into variables.

### Object destructuring

```ts
const user = {
  name: "Surya",
  age: 25,
};

const { name, age } = user;

console.log(name);
console.log(age);
```

### Array destructuring

```ts
const coordinates: [number, number] = [10, 20];

const [x, y] = coordinates;

console.log(x); // 10
console.log(y); // 20
```

### Real-life scenario

When an API returns a user object, destructuring helps take only the fields you need.

```ts
type User = {
  id: number;
  email: string;
  role: string;
};

const apiUser: User = {
  id: 1,
  email: "test@example.com",
  role: "admin",
};

const { email, role } = apiUser;
```
