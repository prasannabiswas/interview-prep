---
id: react-core-hooks
title: Walk me through `useState`, `useEffect`, `useMemo`, `useCallback` and `useRef`. When do you reach for each one?
alsoAsked: "Explain the core hooks: useState, useEffect, useMemo, useCallback and useRef"
followUps:
  - q: Your effect runs twice in development. How do you fix it properly?
    a: >-
      Do not remove Strict Mode or add a `hasRun` ref. The double run exists to expose a missing cleanup, so return a
      cleanup that undoes the effect (abort the fetch, unsubscribe, clear the timer). Then mount, unmount and mount
      again behaves exactly like a single mount, which is what production does.
  - q: When would you store something in `useRef` instead of `useState`?
    a: >-
      When the value does not affect what is rendered: a timer id, an `AbortController`, the previous value of a prop,
      or a DOM node. Changing `ref.current` never re-renders, so anything the UI displays must be state. Also avoid
      reading or writing `ref.current` during render, except to initialise it.
  - q: When do you use `useLayoutEffect` instead of `useEffect`?
    a: >-
      `useLayoutEffect` runs after React updates the DOM but before the browser paints, so you can measure layout (a
      tooltip's size, a scroll position) and re-render without a visible flicker. It blocks painting, so default to
      `useEffect` and switch only when you actually see a flash of wrong layout.
difficulty: easy
tags: [hooks, state]
order: 2
answer: >-
  `useState` adds state in functional components. `useEffect` runs side effects like API calls, timers and
  subscriptions, so API calls usually live inside it. `useMemo` memoizes expensive calculated values and `useCallback`
  memoizes function references. `useRef` stores a mutable value without causing a re-render and is also used for DOM
  access.
note: >-
  In development, React 18+ Strict Mode mounts, unmounts and remounts each component once, so an effect with `[]`
  runs twice there. In production it runs once per mount.
---

### Definition

| Hook | What it does |
| --- | --- |
| `useState` | Adds state in functional components. |
| `useEffect` | Runs side effects like API calls, timers, subscriptions. |
| `useMemo` | Memoizes expensive calculated values. |
| `useCallback` | Memoizes function references. |
| `useRef` | Stores mutable value without causing re-render. Also used for DOM access. |

API calls are usually done inside `useEffect`.

### Example

```tsx
useEffect(() => {
  fetchUsers();
}, []);
```

This runs once when the component mounts (twice in development under Strict Mode).
