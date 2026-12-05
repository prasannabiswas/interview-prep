---
id: javascript-async-await
title: What does `async/await` change compared with `.then()` chains, and what does an `async` function actually return?
alsoAsked: What is async/await?
followUps:
  - q: You `await` three independent API calls one after another. What's wrong with that?
    a: >-
      Each `await` waits for the previous call, so the total time is the sum of all three instead of the slowest one.
      Start them together with `await Promise.all([getUser(), getOrders(), getCart()])`. The same applies to `await`
      inside a `for` loop when the iterations don't depend on each other.
  - q: Why might `return fetchData()` inside a `try` block never reach your `catch`?
    a: >-
      Returning a promise without `await` hands it straight to the caller, so if it rejects later, the rejection happens
      outside this function's `try/catch`. Write `return await fetchData()` inside a `try` block when you want to handle
      the error there.
  - q: Can you use `await` outside an `async` function?
    a: >-
      Yes, at the top level of an ES module. It pauses evaluation of that module and of every module that imports it, so
      a slow top-level `await` delays everything that depends on it. In a classic `<script>` or a `.cjs` file it is a
      syntax error.
difficulty: easy
tags: [async]
order: 9
answer: >-
  `async/await` is cleaner syntax for handling promises. An `async` function always returns a Promise, and `await`
  pauses execution inside the async function until the promise settles. With `try/catch` for errors, async steps read
  like a normal sequence, which makes async code easier to read.
---

### Definition

`async/await` is cleaner syntax for handling promises.

An `async` function always returns a Promise.

```ts
async function getUser(): Promise<string> {
  return "Surya";
}
```

Using `await` pauses execution inside the async function until the promise settles.

```ts
async function loadUser(): Promise<void> {
  try {
    const user = await getUser();
    console.log(user);
  } catch (error) {
    console.log("Something went wrong", error);
  }
}
```

### Real-life scenario

Instead of saying:

“Call restaurant, then if accepted call delivery, then if delivery accepted send message…”

You write the steps like a normal sequence:

```ts
const order = await placeOrder();
const delivery = await assignDelivery(order);
await notifyUser(delivery);
```

It makes async code easier to read.
