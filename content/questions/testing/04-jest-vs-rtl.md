---
id: testing-jest-vs-rtl
title: Jest and React Testing Library are almost always installed together. What job does each one do?
alsoAsked: Jest vs React Testing Library
followUps:
  - q: Could you swap Jest for Vitest and keep your RTL tests?
    a: >-
      Yes. RTL doesn't depend on the runner, and Vitest has a Jest-compatible API, with `vi.fn()` in place of
      `jest.fn()`. You set the `jsdom` or `happy-dom` environment and register the jest-dom matchers in a setup file.
      Vitest fits Vite projects especially well because it reuses the same config and transforms.
  - q: Why does RTL push you towards `getByRole` rather than `getByTestId`?
    a: >-
      RTL's query priority puts accessible queries first, because `getByRole` finds elements the way users and assistive
      technology do, by role and accessible name. If `getByRole('button', { name: /save/i })` can't find your button, a
      screen reader user may struggle too. `getByTestId` is the last resort for elements with no accessible role or
      text.
  - q: What does the jsdom environment not give you?
    a: >-
      jsdom implements the DOM in JavaScript but has no layout engine, so `getBoundingClientRect` returns zeros and APIs
      like `IntersectionObserver`, `ResizeObserver` and `matchMedia` are missing and need mocks. Anything that depends
      on real layout, scrolling or appearance belongs in a browser test, such as Playwright or Vitest browser mode.
difficulty: easy
tags: [testing, tooling]
order: 4
answer: >-
  Jest is the test runner and assertion library. React Testing Library is used to render and interact with React
  components in tests. Usually, both are used together.
note: >-
  `userEvent` ships in the companion package `@testing-library/user-event`, and matchers like `toBeInTheDocument` come
  from `@testing-library/jest-dom`. React Testing Library itself provides `render`, `screen`, `fireEvent` and the queries.
---

### Jest

Jest is a JavaScript testing framework. It provides:

- Test runner
- Assertions
- Mocking
- Coverage
- Snapshot testing

```ts
test("checks value", () => {
  expect(10).toBe(10);
});
```

### React Testing Library

React Testing Library is used to test React components from the user’s perspective. It provides:

- `render`
- `screen`
- `fireEvent`
- `userEvent` (from `@testing-library/user-event`)
- Queries like `getByRole`, `getByText`

```tsx
render(<button>Submit</button>);

expect(screen.getByRole("button", { name: /submit/i })).toBeInTheDocument();
```

### Real-life scenario

Jest is the exam hall. React Testing Library is the method used to inspect React components like a real user.
