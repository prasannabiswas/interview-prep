---
id: css-modules
title: Two components both define `.title` and one breaks the other. How do CSS Modules prevent that?
alsoAsked: What are CSS Modules?
followUps:
  - q: How do you style a third-party component's class from inside a CSS Module?
    a: >-
      Wrap that selector in `:global()`, for example `.wrapper :global(.react-select__menu)`, so it is not renamed
      while still being scoped under your local class. Keep truly global rules such as resets and font faces in a
      global stylesheet imported once, which in Next.js is usually the root layout.
  - q: How do you apply a class conditionally with CSS Modules?
    a: >-
      Build the class list with a helper such as `clsx`, for example `clsx(styles.button, isActive && styles.active)`.
      Class names with dashes must be read with bracket notation, such as `styles['is-active']`, which is why many
      teams write module class names in camelCase.
  - q: Do CSS Modules work with Server Components and SSR?
    a: >-
      Yes. The styles are extracted to static CSS files at build time, so nothing has to run in the browser to inject
      them and there is no runtime cost. That is why they work in Server Components, where runtime CSS-in-JS libraries
      do not.
difficulty: medium
tags: [styling, tooling]
order: 14
answer: >-
  CSS Modules scope CSS locally to a component. They help avoid global class conflicts and are commonly used in React
  and Next.js applications.
note: >-
  The example drops the doc's `: JSX.Element` return type. React 19 removed the global `JSX` namespace, and component
  return types are optional anyway.
---

### Definition

CSS Modules allow CSS classes to be scoped locally to a component.

This prevents class name conflicts.

### Real-life scenario

Two components may both have a class named `.title`. CSS Modules prevent styles from clashing.

### Example

```css title="Button.module.css"
.button {
  background-color: blue;
  color: white;
  padding: 10px 16px;
}
```

```tsx
import styles from "./Button.module.css";

export function Button() {
  return <button className={styles.button}>Click Me</button>;
}
```

The actual generated class name may become something like:

```text
Button_button__a8d91
```
