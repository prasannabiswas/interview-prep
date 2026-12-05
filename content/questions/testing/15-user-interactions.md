---
id: testing-user-interactions
title: A user opens a modal, types a value and submits. How would you test that interaction the way a real user performs it?
alsoAsked: How do you test user interactions?
followUps:
  - q: What's the difference between `userEvent` and `fireEvent`?
    a: >-
      `fireEvent` dispatches a single DOM event. `userEvent` simulates the whole interaction: a click includes pointer
      and focus events, typing fires key and input events for each character, and disabled elements are respected. In
      v14 its methods are async, and the docs recommend calling `userEvent.setup()` before rendering and using the
      returned `user`.
  - q: How do you test keyboard support in a menu or dialog?
    a: >-
      Move focus with `user.tab()`, press keys with `user.keyboard('{Escape}')` or `'{ArrowDown}'`, and assert focus
      with `toHaveFocus()`. For a modal, check that focus moves into it on open, stays inside while tabbing, and returns
      to the trigger after it closes.
  - q: How do you test hover-only UI like a tooltip?
    a: >-
      Use `user.hover()` and `user.unhover()`, then wait for it with `findByRole('tooltip')` if it appears after a
      delay. Also check it opens on keyboard focus, because a tooltip that only appears on mouse hover is unreachable
      for keyboard users.
difficulty: medium
tags: [testing, events]
order: 15
answer: >-
  I test user interactions using React Testing Library and `userEvent` because it behaves closer to real users than
  directly calling functions. I test visible output after the interaction, not internal state.
---

### Definition

Testing user interactions means simulating real user behavior like clicking, typing, selecting, hovering, submitting forms, and keyboard navigation.

### Real-life scenario

A user opens a modal, types a value, submits the form, and sees a success message.

### Example

```tsx
function Counter() {
  const [count, setCount] = React.useState<number>(0);

  return (
    <div>
      <p>Count: {count}</p>

      <button onClick={() => setCount((prev) => prev + 1)}>
        Increment
      </button>
    </div>
  );
}
```

### Test

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

test("increments count on button click", async () => {
  render(<Counter />);

  expect(screen.getByText("Count: 0")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: /increment/i }));

  expect(screen.getByText("Count: 1")).toBeInTheDocument();
});
```

### Form interaction example

```ts
await userEvent.type(screen.getByLabelText(/email/i), "test@example.com");
await userEvent.click(screen.getByRole("button", { name: /submit/i }));
```
