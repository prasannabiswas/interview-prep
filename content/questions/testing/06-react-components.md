---
id: testing-react-components
title: How do you test a React component so the test keeps passing when someone refactors its internals?
alsoAsked: How do you test a React component?
followUps:
  - q: How do you test a component that needs context, a router or a data cache?
    a: >-
      Write a custom `render` helper that wraps the component in the providers it needs, such as theme, router and a
      fresh `QueryClient` per test, and use it everywhere. A new client per test stops cached data leaking between
      tests. Pass overrides like the initial route or preloaded state through the helper's options.
  - q: How do you test error and empty states, not just the happy path?
    a: >-
      Drive them through the same inputs users hit: make the mocked API return an error or an empty list for that test,
      then assert the error message or empty-state text appears. For a render crash, render inside your error boundary
      and assert the fallback. React logs caught errors with `console.error`, so silence it in that test only.
  - q: When would you use `queryBy` instead of `getBy`?
    a: >-
      To assert that something is not there. `getBy` throws when nothing matches, so
      `expect(screen.queryByText(/error/i)).not.toBeInTheDocument()` is the readable way to check absence. Use `findBy`
      for something that appears later and `waitForElementToBeRemoved` for something that should go away.
difficulty: medium
tags: [testing, components]
order: 6
answer: >-
  I test React components by rendering them, querying elements like a user, performing interactions, and asserting
  visible output or callback behavior.
note: >-
  The component samples in this deck drop the doc's `: JSX.Element` return types. React 19 removed the global `JSX`
  namespace, so those annotations no longer compile in a fresh app, and component return types are optional anyway.
---

### Definition

A React component should be tested based on what the user sees and does, not internal implementation details.

### Real-life scenario

For a button component, test whether it renders correctly and calls `onClick` when clicked.

### Example

```tsx
type ButtonProps = {
  label: string;
  onClick: () => void;
};

function Button({ label, onClick }: ButtonProps) {
  return <button onClick={onClick}>{label}</button>;
}
```

### Test

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

test("calls onClick when button is clicked", async () => {
  const handleClick = jest.fn();

  render(<Button label="Save" onClick={handleClick} />);

  await userEvent.click(screen.getByRole("button", { name: /save/i }));

  expect(handleClick).toHaveBeenCalledTimes(1);
});
```
