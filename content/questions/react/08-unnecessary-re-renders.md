---
id: react-unnecessary-re-renders
title: Typing in a search box re-renders the whole dashboard. What usually causes that, and how do you fix it?
alsoAsked: What causes unnecessary re-renders, and how do you avoid them?
followUps:
  - q: How do you confirm which components re-render, and why, before you start memoising?
    a: >-
      Use the React DevTools Profiler: record the interaction, read the flame chart, and enable "Record why each
      component rendered while profiling" to see whether props, state, hooks or the parent caused each render. The
      "Highlight updates" setting shows it live. Measure first, because memoising cheap components only adds overhead.
  - q: A context value changes and every consumer re-renders. How do you limit that?
    a: >-
      Every component that reads a context re-renders when the value changes by reference, and `React.memo` does not
      stop it. Memoise the provider value with `useMemo`, split contexts by concern (or state vs dispatch), or move
      fast-changing state into a store with selectors such as Zustand, Redux or `useSyncExternalStore`.
  - q: Does the React Compiler make `React.memo`, `useMemo` and `useCallback` unnecessary?
    a: >-
      Mostly, for code it can compile. It memoises components, JSX and values at build time, which fixes the inline
      object and function problem without manual hooks. It cannot help when a prop genuinely changes on every keystroke
      or a broad context value changes, and it skips components that break the Rules of React.
difficulty: medium
tags: [performance, rendering, hooks, senior]
order: 8
answer: >-
  Unnecessary re-renders are caused by state updates, parent re-renders, new object/function references, overused
  context, and expensive calculations in render. I avoid them by keeping state close to where it is used, memoizing
  components with `React.memo` and expensive values with `useMemo`, stabilizing callback references with
  `useCallback`, using proper keys, splitting large components, and avoiding unnecessary context updates.
note: >-
  A stable `user` reference only skips the child's render when `Child` is wrapped in `React.memo`. Without it, the
  child re-renders whenever the parent does, so `useMemo` alone does not help here.
---

### Definition

Unnecessary re-rendering happens when a React component renders again even though the UI output does not need to
change.

### Real-life scenario

Typing in a search box causes the entire dashboard, chart, sidebar, and table to re-render even though only the
search result needs to update.

### Common causes

- State kept too high in component tree
- Parent re-rendering all children
- Inline object/function props
- Missing `React.memo`
- Context value changing too often
- Expensive calculations inside render
- Bad key usage

### Common techniques

- Keep state close to where it is used
- Use `React.memo`
- Use `useMemo` for expensive values
- Use `useCallback` for stable functions
- Avoid inline object props
- Split large components
- Avoid overusing context
- Use proper keys

### Bad example

```tsx
function Parent() {
  const user = {
    name: "Surya",
  };

  return <Child user={user} />;
}
```

A new `user` object is created on every render, so a memoized `Child` sees a changed prop every time.

### Better example

```tsx
import { useMemo } from "react";

function Parent() {
  const user = useMemo(() => {
    return {
      name: "Surya",
    };
  }, []);

  return <Child user={user} />;
}
```

### Use `React.memo`

```tsx
import React from "react";

type ChildProps = {
  name: string;
};

const Child = React.memo(function Child({ name }: ChildProps) {
  console.log("Child rendered");

  return <p>{name}</p>;
});

export default Child;
```
