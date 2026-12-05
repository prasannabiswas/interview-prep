---
id: system-design-component-library
title: You're asked to build a component library that five product teams will share. How would you design it?
alsoAsked: Design a reusable component library
followUps:
  - q: How do you stop the library from turning into a dumping ground for one team's business components?
    a: >-
      Set a clear bar: a component joins the library only when it is generic and at least two teams need it.
      Domain-specific pieces stay in the product app and are built by composing library primitives. Favour composition
      (`children`, slots) over adding a new prop for every special case, and have the design-system team review
      contributions.
  - q: How would you package the library so apps don't pay for components they never use?
    a: >-
      Publish ES modules with per-component entry points through the `exports` field and mark the package
      `"sideEffects": false` (listing CSS files as exceptions) so bundlers can tree-shake it. Keep `react` and
      `react-dom` as `peerDependencies` so apps never end up with two copies of React. Avoid bundling heavy
      dependencies, like a date library, into every component.
  - q: How do design tokens get from the design tool into the code?
    a: >-
      Keep tokens as platform-neutral data such as JSON and use a build step like Style Dictionary to generate CSS
      variables, TypeScript constants or native values from that one source. Layer semantic tokens (`color.surface`,
      `color.danger`) on top of primitive palette tokens (`blue.600`), so a theme or rebrand remaps the semantic layer
      without touching components.
difficulty: medium
tags: [components, architecture, tooling]
order: 1
answer: >-
  I would design a reusable component library with design tokens, strongly typed React components, accessibility
  support, Storybook documentation, testing, and versioning. The library should contain generic UI components only,
  not business-specific logic.
note: >-
  The code samples in this deck drop the doc's `: JSX.Element` return types. React 19 removed the global `JSX`
  namespace, so those annotations no longer compile in a fresh app, and component return types are optional anyway.
---

### Problem meaning

A reusable component library is a shared collection of UI components like buttons, inputs, modals, tables, dropdowns, cards, and forms that can be used across multiple frontend apps.

### Real-life scenario

In a large company, many teams build different dashboards. Without a shared component library, every team creates its own button, modal, and table, causing inconsistent UI.

### Architecture approach

```text
Component Library
│
├── Foundations
│   ├── colors
│   ├── typography
│   ├── spacing
│   └── shadows
│
├── Basic Components
│   ├── Button
│   ├── Input
│   ├── Checkbox
│   └── Badge
│
├── Complex Components
│   ├── Modal
│   ├── Table
│   ├── Dropdown
│   └── DatePicker
│
├── Hooks
│   ├── useDebounce
│   ├── useClickOutside
│   └── useMediaQuery
│
└── Documentation
    └── Storybook
```

### Practical implementation

```tsx
type ButtonVariant = "primary" | "secondary" | "danger";

type ButtonProps = {
  children: React.ReactNode;
  variant?: ButtonVariant;
  disabled?: boolean;
  onClick?: () => void;
};

export function Button({
  children,
  variant = "primary",
  disabled = false,
  onClick,
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`btn btn-${variant}`}
    >
      {children}
    </button>
  );
}
```

### Important design points

- Use TypeScript for strong props typing
- Use Storybook for documentation
- Use design tokens for colors and spacing
- Support accessibility
- Support dark mode
- Write unit tests
- Use semantic versioning
- Avoid business-specific logic
