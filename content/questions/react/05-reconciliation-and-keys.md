---
id: react-reconciliation-and-keys
title: Walk me through how React decides what to change in the DOM after a re-render, and where keys fit in.
alsoAsked: How does React reconciliation work internally, and why do list items need keys?
followUps:
  - q: What actually breaks if you use the array index as the key?
    a: >-
      When items are inserted, removed or reordered, an index now points at a different item, so React reuses the wrong
      component instance. Local state such as typed input text, a checkbox or an open accordion stays at that position
      and ends up on the wrong row. Index keys are only safe for static lists that never reorder or filter.
  - q: What happens when a different element type, or a different key, appears at the same position?
    a: >-
      React treats it as a new component: it unmounts the old subtree (state lost, effects cleaned up) and mounts a
      fresh one. That is why a component defined inside another component's body resets its state on every render, and
      why changing `key` is a deliberate way to reset a form when the selected record changes.
  - q: Do keys need to be globally unique, and can you generate them with `Math.random()`?
    a: >-
      They only need to be unique among siblings in the same list. Never generate them during render with
      `Math.random()` or `crypto.randomUUID()`: a new key on every render remounts every item, throwing away state and
      DOM nodes. Use a stable id from the data, or assign one when the item is created.
difficulty: hard
tags: [rendering, performance, senior]
order: 5
answer: >-
  React reconciliation compares the old and new virtual DOM trees, works out the changes needed, and updates the real
  DOM efficiently. Keys help React identify list items correctly and avoid unnecessary remounts.
note: >-
  The doc said React finds the “minimum” changes. Its diff is a fast heuristic (an element of a different type
  replaces the whole subtree, and keys match list items), not a true minimal tree diff, so the answer now says “the
  changes needed”.
---

### Definition

Reconciliation is how React compares the previous virtual tree with the new virtual tree and updates only what
changed.

### Important role of keys

React keys help React identify list items efficiently.

```tsx
{users.map((user) => (
  <li key={user.id}>{user.name}</li>
))}
```
