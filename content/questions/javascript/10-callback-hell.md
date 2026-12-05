---
id: javascript-callback-hell
title: You inherit code with callbacks nested four levels deep to load a user, their posts and comments. How would you refactor it, and why?
alsoAsked: Explain callback hell and how to avoid it
followUps:
  - q: The old library only takes Node-style callbacks. How do you use it with `async/await`?
    a: >-
      Wrap it in a promise, as in `new Promise((resolve, reject) => oldApi(args, (err, data) => (err ? reject(err) :
      resolve(data))))`. In Node, `util.promisify` does this for any error-first callback function, and most core
      modules already ship promise versions such as `fs/promises`.
  - q: Is switching to `.then()` always enough to fix the problem?
    a: >-
      Not if you nest `.then()` calls inside each other, which recreates the pyramid with promises. Return the next
      promise from each `.then()` so the chain stays flat and one `.catch()` sees every error. If the steps don't depend
      on each other, run them together with `Promise.all` instead of chaining them.
  - q: Apart from readability, what goes wrong with deeply nested callbacks?
    a: >-
      Error handling. Each level has to check and forward its own error, and an exception thrown inside an async
      callback cannot be caught by a `try/catch` around the outer call. It is also easy for a library to call your
      callback twice or never, which promises prevent because they settle only once.
difficulty: easy
tags: [async, functions]
order: 10
answer: >-
  Callback hell happens when callbacks are nested inside callbacks, making code hard to read, debug, and maintain. I
  avoid it by returning Promises and chaining `.then()` with one `.catch()`, or better, by using `async/await` with
  `try/catch`. Promises and async/await make the flow linear.
---

### Definition

Callback hell happens when callbacks are nested inside callbacks, making code hard to read and maintain.

```ts
getUser(1, (user) => {
  getPosts(user.id, (posts) => {
    getComments(posts[0].id, (comments) => {
      console.log(comments);
    });
  });
});
```

This becomes difficult to debug.

### Avoid it using Promises

```ts
getUserPromise(1)
  .then((user) => getPostsPromise(user.id))
  .then((posts) => getCommentsPromise(posts[0].id))
  .then((comments) => console.log(comments))
  .catch((error) => console.log(error));
```

### Better: use async/await

```ts
async function loadComments(): Promise<void> {
  try {
    const user = await getUserPromise(1);
    const posts = await getPostsPromise(user.id);
    const comments = await getCommentsPromise(posts[0].id);

    console.log(comments);
  } catch (error) {
    console.log(error);
  }
}
```

### Real-life scenario

Callback hell is like asking one person for permission, then another, then another, all inside each previous conversation. Promises and async/await make the flow linear.
