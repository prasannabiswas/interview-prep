---
id: javascript-promise-all-race-allsettled
title: Your dashboard fetches three APIs in parallel. When would you reach for `Promise.all` vs `Promise.allSettled` vs `Promise.race`?
alsoAsked: Difference between Promise.all, Promise.race, and Promise.allSettled
followUps:
  - q: If one request in `Promise.all` rejects, do the other requests stop?
    a: >-
      No. `Promise.all` rejects as soon as the first promise fails, but the others keep running and their results are
      simply ignored. To actually cancel the in-flight `fetch` calls, give them a shared `AbortController` signal and
      call `abort()` in the `catch`.
  - q: What does `Promise.any` do, and how is it different from `race`?
    a: >-
      `Promise.any` resolves with the first promise that fulfils and ignores rejections; it only rejects, with an
      `AggregateError` holding every reason, if all of them reject. `race` settles with whichever promise settles first,
      so one fast failure wins. `any` fits "use whichever mirror responds successfully first".
  - q: How would you add a timeout to a request with `Promise.race`, and what's the catch?
    a: >-
      Race the request against a promise that rejects after N milliseconds. The catch is that the losing `fetch` keeps
      running in the background. In modern code pass `signal: AbortSignal.timeout(5000)` to `fetch` instead, which
      really aborts the request and rejects with a `TimeoutError`.
difficulty: medium
tags: [async]
order: 8
answer: >-
  `Promise.all` waits for all promises to succeed; if one fails, the whole result fails. `Promise.race` returns the
  result of the first promise that settles, whether success or failure. `Promise.allSettled` waits for all promises to
  finish, whether they succeed or fail, and returns the status of each one.
---

### `Promise.all`

Waits for all promises to succeed. If one fails, the whole result fails.

```ts
const userPromise = Promise.resolve("User");
const postsPromise = Promise.resolve("Posts");

Promise.all([userPromise, postsPromise]).then((result) => {
  console.log(result); // ["User", "Posts"]
});
```

#### Real-life scenario

Opening a dashboard where user profile, posts, and notifications are all required. If one fails, the dashboard cannot fully load.

### `Promise.race`

Returns the result of the first promise that settles, whether success or failure.

```ts
const api1 = new Promise((resolve) =>
  setTimeout(() => resolve("API 1"), 1000)
);

const api2 = new Promise((resolve) =>
  setTimeout(() => resolve("API 2"), 500)
);

Promise.race([api1, api2]).then((result) => {
  console.log(result); // API 2
});
```

#### Real-life scenario

You request data from multiple servers and use whichever server responds first.

### `Promise.allSettled`

Waits for all promises to finish, whether they succeed or fail.

```ts
const p1 = Promise.resolve("Success");
const p2 = Promise.reject("Failed");

Promise.allSettled([p1, p2]).then((result) => {
  console.log(result);
});
```

Output:

```text
[
  { status: "fulfilled", value: "Success" },
  { status: "rejected", reason: "Failed" }
]
```

#### Real-life scenario

Uploading 10 images. Even if 2 fail, you still want to know which 8 succeeded.
