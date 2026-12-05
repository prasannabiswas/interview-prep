---
id: react-stale-closures
title: Your `setInterval` keeps logging the initial count even after the state changes. Why, and how do you fix it?
alsoAsked: What are stale closures in React?
followUps:
  - q: If you add `count` to the dependency array, what happens to the interval?
    a: >-
      The effect cleans up and runs again on every change, so the interval is cleared and recreated each time `count`
      changes. That works, but it resets the timer's rhythm. For a ticking counter it is cleaner to keep `[]` and use
      the updater form, or read the latest value from a ref.
  - q: How does the ref fix work, and when is it the right choice?
    a: >-
      Keep `latestRef.current = count` up to date and read `latestRef.current` inside the long-lived callback. The
      callback stays stable but always sees the current value, which suits sockets, subscriptions and third-party
      listeners you do not want to re-attach. React 19.2's `useEffectEvent` is the built-in version of this pattern.
  - q: Why does the `react-hooks/exhaustive-deps` lint rule matter here?
    a: >-
      It flags values used inside an effect or callback but missing from its dependency array, which is exactly how
      stale closures slip in. Disabling it usually hides a bug. Fix it by adding the dependency, moving the value inside
      the effect, using an updater, or using an effect event.
difficulty: medium
tags: [hooks, state, functions, senior]
order: 9
answer: >-
  A stale closure happens when a callback captures an old state value. In React, I fix it using dependency arrays,
  functional state updates, or refs depending on the case.
---

### Definition

A stale closure happens when a function remembers an old value of state or props.

### Example

```tsx
function Counter() {
  const [count, setCount] = React.useState<number>(0);

  React.useEffect(() => {
    const timer = setInterval(() => {
      console.log(count); // stale value
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return <button onClick={() => setCount(count + 1)}>Add</button>;
}
```

The effect runs once, so the interval keeps logging the `count` from the first render.

### Fix

When the callback updates state, use a functional update so it always starts from the latest value:

```tsx
setCount((prev) => prev + 1);
```

When the callback reads state, include the dependency so the effect runs again with the fresh value:

```tsx
React.useEffect(() => {
  console.log(count);
}, [count]);
```
