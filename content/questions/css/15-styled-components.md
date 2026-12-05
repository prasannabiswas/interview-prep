---
id: css-styled-components
title: What does a CSS-in-JS library like `styled-components` give you over plain CSS files?
alsoAsked: What is styled-components?
followUps:
  - q: What is the performance cost of runtime CSS-in-JS?
    a: >-
      Styles are generated and injected while components render, which adds JavaScript to the bundle and work on
      renders that change style props, and SSR needs extra setup to collect the styles. That is why many teams have
      moved to zero-runtime options such as CSS Modules, Tailwind, vanilla-extract or Linaria.
  - q: Can you use `styled-components` in React Server Components?
    a: >-
      Not directly. It relies on React context and runtime style injection, so styled components must live in Client
      Components, and the Next.js App Router also needs a style registry built on `useServerInsertedHTML` to flush
      styles during SSR. That limitation is a common reason to choose a zero-runtime approach for new App Router
      projects.
  - q: Why do the props in the example start with `$`, as in `$primary`?
    a: >-
      They are transient props. styled-components does not forward `$`-prefixed props to the underlying DOM element,
      which avoids React's unknown-attribute warnings and keeps style-only props out of the HTML.
difficulty: medium
tags: [styling, tooling]
order: 15
answer: >-
  `styled-components` is a CSS-in-JS library that lets us write component-scoped styles inside JavaScript or
  TypeScript. It supports dynamic styling based on props and avoids global CSS conflicts.
note: >-
  The example drops the doc's `: JSX.Element` return type (React 19 removed the global `JSX` namespace).
  styled-components injects styles at runtime, so in the Next.js App Router it only works in Client Components set
  up with a style registry.
  In 2025 the styled-components maintainers announced maintenance mode (fixes only). Its runtime style injection also needs a style registry and Client Components in the Next.js App Router, so new projects usually pick CSS Modules, Tailwind or a zero-runtime CSS-in-JS library.
---

### Definition

`styled-components` is a CSS-in-JS library. It allows writing CSS directly inside JavaScript or TypeScript components.

### Real-life scenario

A button component can have styles and logic in the same file.

### Example

```tsx
import styled from "styled-components";

const Button = styled.button`
  background-color: blue;
  color: white;
  padding: 10px 16px;
  border: none;
  border-radius: 6px;

  &:hover {
    background-color: darkblue;
  }
`;

export function App() {
  return <Button>Click Me</Button>;
}
```

### Props-based styling

```ts
import styled from "styled-components";

type ButtonProps = {
  $primary?: boolean;
};

const Button = styled.button<ButtonProps>`
  background-color: ${(props) => (props.$primary ? "blue" : "gray")};
  color: white;
`;
```
