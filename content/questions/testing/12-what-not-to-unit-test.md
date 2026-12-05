---
id: testing-what-not-to-unit-test
title: Your unit tests break on every refactor even when the app still works. What are you testing that you shouldn't be?
alsoAsked: What should not be unit tested?
followUps:
  - q: How do you test a private helper if you shouldn't test it directly?
    a: >-
      Test it through the public function or component that uses it. If the helper has enough logic to deserve its own
      tests, that is a sign it should be extracted into its own module with a public API and tested there.
  - q: Should a test check that a CSS class was applied?
    a: >-
      Usually not, because class names are an implementation detail that changes with refactors. Assert the user-facing
      effect instead, such as `toBeDisabled()` or an attribute like `aria-expanded="true"` or `aria-current="page"`. How
      it actually looks is better covered by visual regression tests.
  - q: If you don't test third-party libraries, do you skip anything that uses them?
    a: >-
      No. You don't test the library itself, but you do test your integration with it: that your props and callbacks are
      wired correctly and the result the user sees is right. For example, test that choosing a date submits the right
      value, not that the date picker's calendar renders.
difficulty: medium
tags: [testing]
order: 12
answer: >-
  I avoid unit testing third-party libraries, framework behavior, implementation details, and simple static markup. I
  focus on business logic, user behavior, edge cases, and important UI states.
---

### Definition

Not everything needs unit testing. Unit tests should focus on meaningful logic, not framework internals or simple static markup.

### Should usually not unit test

- Third-party library behavior
- Simple static UI with no logic
- Implementation details
- CSS styles in detail
- Private internal functions directly
- Framework behavior
- Generated code

### Bad test example

```ts
expect(component.state.isOpen).toBe(true);
```

This tests implementation detail.

### Better test

```ts
expect(screen.getByText("Modal content")).toBeInTheDocument();
```

This tests user-visible behavior.

### Real-life scenario

Do not test whether React’s `useState` works. Test what the user sees after clicking a button.
