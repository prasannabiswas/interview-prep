---
id: coding-fetch-and-transform
title: Fetch users from a REST API and map each one to a `{ id, fullName, email, city }` shape for the UI. Handle HTTP errors properly.
alsoAsked: Fetch data from an API and transform it in TypeScript
followUps:
  - q: Why check `response.ok` when the code already has a `try/catch`?
    a: >-
      `fetch` only rejects on network failures, such as no connection or a CORS block. A 404 or 500 still resolves,
      with `ok` set to false, so without the check the code would try to treat an error body as `ApiUser[]`. Throwing
      on `!response.ok` sends HTTP errors to the same `catch`.
  - q: Does annotating the data as `ApiUser[]` guarantee the API returns that shape?
    a: >-
      No. `response.json()` returns `Promise<any>`, so the annotation is only a compile-time assumption. If the API
      drops `address`, `user.address.city` throws at runtime. Validate at the boundary with a schema library such as
      Zod, or guard optional fields with `user.address?.city`.
  - q: Is returning an empty array on error a good idea?
    a: >-
      It keeps the caller simple, but the UI can no longer tell no users apart from a failed request, so it may show
      an empty state instead of an error with a retry button. In real code, rethrow or return a result such as `{
      data, error }` and let the caller decide; swallowing the error is acceptable only for non-critical widgets.
difficulty: medium
tags: [implementation, async, data-fetching, typescript]
order: 14
answer: >-
  Type both shapes (`ApiUser` for the response, `User` for what the UI needs), `await fetch`, throw when
  `response.ok` is false, then `map` each API user into the cleaner shape. Errors are caught and logged and an empty
  array is returned, so the caller always gets `User[]`. The transform is O(n) for n users.
---

### Definition

Example: fetch users from an API and transform the response into a cleaner format.

### Implementation

```ts
type ApiUser = {
  id: number;
  name: string;
  email: string;
  username: string;
  address: {
    city: string;
  };
};

type User = {
  id: number;
  fullName: string;
  email: string;
  city: string;
};

async function fetchAndTransformUsers(): Promise<User[]> {
  try {
    const response = await fetch("https://jsonplaceholder.typicode.com/users");

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const data: ApiUser[] = await response.json();

    const transformedUsers: User[] = data.map((user) => {
      return {
        id: user.id,
        fullName: user.name,
        email: user.email,
        city: user.address.city,
      };
    });

    return transformedUsers;
  } catch (error) {
    console.error("Failed to fetch users:", error);
    return [];
  }
}
```

### Usage

```ts
fetchAndTransformUsers().then((users) => {
  console.log(users);
});
```
