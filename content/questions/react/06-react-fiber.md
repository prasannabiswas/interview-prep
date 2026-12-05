---
id: react-fiber
title: What problem did React Fiber solve, and how does it keep a large render from freezing the UI?
alsoAsked: Explain React Fiber
followUps:
  - q: What is a fiber, concretely?
    a: >-
      A plain JavaScript object for each component instance or host element. It holds the type, props, the hooks list
      and pointers to its child, sibling and parent (`return`). React walks this linked structure in a loop instead of
      recursing on the call stack, so it can stop after any unit and resume later. It keeps a current tree and a
      work-in-progress tree and swaps them on commit.
  - q: Can React pause halfway through updating the DOM?
    a: >-
      No. The render phase is interruptible: React can pause it, throw the work away and start again, which is why
      rendering must be pure. The commit phase, where DOM changes are applied and layout effects run, is synchronous, so
      the user never sees a half-updated screen.
  - q: How do you actually opt into that interruptible rendering in your own code?
    a: >-
      Mark the update as non-urgent with `startTransition` (or `useTransition` to also get `isPending`), or pass a
      fast-changing value through `useDeferredValue`. Typing stays urgent while the heavy list re-renders in the
      background, and React abandons the stale render if new input arrives.
difficulty: hard
tags: [rendering, performance, senior]
order: 6
answer: >-
  React Fiber is the internal architecture React uses for rendering and reconciliation. It allows React to split work
  into small chunks, prioritize updates, pause and resume rendering, and improve responsiveness for complex UIs.
note: >-
  Pausing a render only happens for concurrent updates (React 18+ `startTransition`, `useDeferredValue`, Suspense).
  Ordinary state updates still render in one go, so the large list in the scenario must be rendered in a transition.
---

### Definition

React Fiber is React's internal rendering engine. It helps React break rendering work into small units so the UI can
stay responsive.

### Real-life scenario

If a large list is rendering as a non-urgent update, React Fiber can pause work, handle a user click, then continue
rendering.
