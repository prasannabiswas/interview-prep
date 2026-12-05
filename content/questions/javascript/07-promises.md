---
id: javascript-promises
title: What does a Promise actually represent, and how do `.then()` and `.catch()` keep async code manageable compared with callbacks?
alsoAsked: Explain promises
followUps:
  - q: Does the function you pass to `new Promise()` run asynchronously?
    a: >-
      No. The executor runs synchronously, at the moment the promise is created; only the `.then()` and `.catch()`
      callbacks run later, as microtasks. Also, once `resolve` or `reject` has been called the promise is settled, and
      any later call to either is ignored.
  - q: What happens when a rejected promise has no `.catch()`?
    a: >-
      Browsers fire an `unhandledrejection` event on `window` and log "Uncaught (in promise)" in the console. Node,
      since v15, treats it as an uncaught error and exits the process by default. So every chain should end in a
      `.catch()` or an awaited `try/catch`, and you should reject with `Error` objects so you get a stack trace.
  - q: Why does returning a value from a `.then()` callback matter?
    a: >-
      `.then()` always returns a new promise that resolves with whatever the callback returns, and if the callback
      returns a promise, the chain waits for it. Forget the `return` and the next `.then()` receives `undefined` and
      runs before the inner work finishes, while any error from that inner work skips your `.catch()`.
difficulty: easy
tags: [async]
order: 7
answer: >-
  A Promise represents a value that may be available now, later, or never. It has three states: pending, fulfilled,
  and rejected. We handle the result with `.then()` and errors with `.catch()`. Promises help avoid callback hell and
  make async code easier to manage.
---

### Definition

A Promise represents a value that may be available now, later, or never.

It has three states:

- pending
- fulfilled
- rejected

### Example

```ts
function fetchUser(id: number): Promise<string> {
  return new Promise((resolve, reject) => {
    if (id > 0) {
      resolve("User found");
    } else {
      reject("Invalid user id");
    }
  });
}

fetchUser(1)
  .then((result) => {
    console.log(result);
  })
  .catch((error) => {
    console.log(error);
  });
```

### Real-life scenario

Ordering food online is like a Promise.

- At first, the order is pending.
- If the restaurant accepts it, it is fulfilled.
- If the restaurant cancels it, it is rejected.

Promises help avoid callback hell and make async code easier to manage.
