---
id: react-conditional-rendering-and-forms
title: How do you conditionally render UI in React, and how do you wire a form input so React owns its value?
alsoAsked: How do you handle conditional rendering and forms in React?
followUps:
  - q: Why can `{items.length && <List />}` render a stray `0` on the page?
    a: >-
      `&&` returns the left operand when it is falsy. `false`, `null` and `undefined` render nothing, but `0` is a valid
      React child and shows up as text. Use `items.length > 0 && ...` or a ternary. In React Native the same bug can
      crash the app, because raw text outside `<Text>` is not allowed.
  - q: What is the difference between hiding something with a condition and hiding it with CSS?
    a: >-
      Conditional rendering unmounts the subtree, so its state is lost and its effects clean up; it starts fresh when
      shown again. Hiding with CSS keeps it mounted with its state, but it still renders and its effects keep running.
      React 19.2's `<Activity mode="hidden">` sits in between: it keeps state but unmounts effects while hidden.
  - q: How would you handle a form submission in React 19 without `onSubmit` and `preventDefault`?
    a: >-
      Pass a function to `<form action={fn}>`. React calls it with the `FormData` inside a transition, `useActionState`
      gives you the result and an `isPending` flag, and `useFormStatus` reads the pending state from a child such as the
      submit button. Inputs can stay uncontrolled with `name` attributes, and React resets the form after the action
      succeeds.
difficulty: easy
tags: [rendering, forms]
order: 3
answer: >-
  I render UI based on a condition using a ternary, `&&`, or `if`. For forms I use state and `onChange`, so each
  input's value is controlled by React state.
---

### Conditional rendering

Render UI based on a condition using a ternary, `&&`, or `if`.

### Form handling

Use state and `onChange`. An input handled this way is a **controlled component**: its value is controlled by React
state. An input whose value is handled by the DOM itself is an **uncontrolled component**.
