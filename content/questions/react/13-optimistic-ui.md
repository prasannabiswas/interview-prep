---
id: react-optimistic-ui
title: When a user taps Like, how would you show it instantly, and what happens if the request then fails?
alsoAsked: Explain optimistic UI updates
followUps:
  - q: How does React 19's `useOptimistic` change this?
    a: >-
      `useOptimistic(state, updateFn)` returns a value you update inside an Action or `startTransition`. React shows it
      while the Action is pending, then falls back to the real `state` when the Action finishes, so a failed request
      rolls back without a manual reset in `catch`. You still show the error message yourself.
  - q: When would you not update optimistically?
    a: >-
      When failure is likely or costly for the user to undo: payments, placing orders, irreversible deletes, or results
      the server decides, such as stock checks or generated ids. Show a pending state there and update the UI only after
      the server confirms.
  - q: The user taps Like and Unlike quickly several times. How do you keep the count correct?
    a: >-
      Each click captures its own previous value, so a rollback can restore a stale state, and responses can arrive out
      of order. Use functional updates, refetch the true value after the request settles, and debounce or serialise
      toggles. TanStack Query does this with `onMutate` (cancel and snapshot), `onError` (roll back) and `onSettled`
      (invalidate).
difficulty: medium
tags: [state, data-fetching, senior]
order: 13
answer: >-
  Optimistic UI improves perceived speed by updating the interface immediately. If the server request fails, we roll
  back the UI and show an error.
---

### Definition

Optimistic UI means updating the UI before the server confirms success.

### Real-life scenario

When a user likes a post, the like count increases immediately. If the API fails, we roll back.

```ts
async function likePost(): Promise<void> {
  setLiked(true);

  try {
    await api.likePost();
  } catch {
    setLiked(false);
  }
}
```
