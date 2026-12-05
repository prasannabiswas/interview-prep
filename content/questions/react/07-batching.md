---
id: react-batching
title: You call three state setters in one click handler. How many times does the component render, and why?
alsoAsked: How does React batching improve rendering?
followUps:
  - q: Are updates inside `setTimeout`, a promise or a native event listener batched too?
    a: >-
      Since React 18 with `createRoot`, yes: automatic batching applies to updates from any source. Before React 18, or
      with the legacy `ReactDOM.render`, only updates inside React event handlers were batched, so each setter in a
      `.then` callback caused its own render.
  - q: Why does calling `setCount(count + 1)` three times only add one?
    a: >-
      All three calls read the same `count` from that render's closure, so each queues `0 + 1`. Batching does not update
      the variable between calls. Use the updater form, `setCount((c) => c + 1)`, so each call starts from the latest
      queued value.
  - q: How do you force an update to reach the DOM before the next line runs?
    a: >-
      Wrap it in `flushSync` from `react-dom`, for example to render a newly added item before scrolling to it. It opts
      out of batching and can hurt performance, so keep it for those rare cases.
difficulty: medium
tags: [state, rendering, performance, senior]
order: 7
answer: >-
  React batching improves performance by combining multiple state updates into a single render cycle. This reduces
  unnecessary DOM work and makes UI updates more efficient.
---

### Definition

React batching groups multiple state updates into one render.

### Example

```tsx
setCount((prev) => prev + 1);
setName("Surya");
setOpen(true);
```

Instead of rendering three times, React can render once.
