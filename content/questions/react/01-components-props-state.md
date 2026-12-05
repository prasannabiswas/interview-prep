---
id: react-components-props-state
title: Explain how components, props and state fit together. Who owns each, and who is allowed to change it?
alsoAsked: What are components, props and state?
followUps:
  - q: Why shouldn't a child mutate its props, and what do you do when it needs to change that value?
    a: >-
      Props belong to the parent. Mutating them does not trigger a re-render and breaks one-way data flow, so the UI
      drifts out of sync. Lift the state up instead: the parent owns it and passes down both the value and a callback
      such as `onChange` for the child to call.
  - q: Should you copy a prop into state with `useState(props.value)`?
    a: >-
      Usually not. The initial value is read only on the first render, so later prop changes are ignored and the two
      copies drift apart. Derive the value during render instead, or, if you really need an editable copy that resets
      when the source changes, give the component a `key` tied to that source so it remounts.
  - q: What actually makes a component re-render?
    a: >-
      Its own state being set to a new value (React skips it when the new value is `Object.is`-equal to the current
      one), its parent re-rendering, or a context it reads changing. A props change is not a separate trigger: new props
      only arrive because the parent rendered again.
difficulty: easy
tags: [components, state]
order: 1
answer: >-
  Components are reusable UI blocks. Props are data passed from parent to child, and they are read-only. State is
  internal component data that can change; in functional components it is added with `useState`.
note: >-
  The code samples in this deck drop the doc's `: JSX.Element` return types. React 19 removed the global `JSX`
  namespace, so those annotations no longer compile, and component return types are optional anyway.
---

### Definition

| Concept | Meaning |
| --- | --- |
| Components | Reusable UI blocks. |
| Props | Data passed from parent to child. Read-only. |
| State | Internal component data that can change. |
