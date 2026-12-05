---
id: react-controlled-vs-uncontrolled
title: How do controlled and uncontrolled inputs differ, and which would you use for a complex form with validation?
alsoAsked: Controlled vs uncontrolled components
followUps:
  - q: React warns that a component is changing an uncontrolled input to be controlled. What happened?
    a: >-
      The `value` was `undefined` on the first render (for example `useState()` with no initial value, or a field
      missing until data loads), so React treated the input as uncontrolled. Later it became a string. Initialise with
      an empty string, or pass `value ?? ''`, so the input is controlled from the start.
  - q: A 50-field form re-renders on every keystroke. How would you fix it?
    a: >-
      If all values live in one state object at the top, every keystroke re-renders every field. Split fields into
      memoised components that receive only their own value, or use a form library like react-hook-form, which registers
      inputs as uncontrolled through refs and re-renders only what subscribes to a field, while still running
      validation.
  - q: How do you give an uncontrolled input an initial value, and how do you reset it?
    a: >-
      Use `defaultValue` (or `defaultChecked`), not `value`; React reads it only on mount. To reset, call `form.reset()`
      or change the input's `key` to remount it. A file input is always uncontrolled, because its value can only be set
      by the user.
difficulty: medium
tags: [forms, components, senior]
order: 4
answer: >-
  Controlled components store form values in React state, giving full control and validation. Uncontrolled components
  store values in the DOM and are accessed using refs. Controlled components are preferred for complex forms.
---

### Controlled

React controls the form value: the input value is controlled by React state.

```tsx
const [email, setEmail] = React.useState<string>("");

<input value={email} onChange={(e) => setEmail(e.target.value)} />;
```

### Uncontrolled

The DOM controls the value: the input value is handled by the DOM itself.

```tsx
const inputRef = React.useRef<HTMLInputElement>(null);

<input ref={inputRef} />;
```
