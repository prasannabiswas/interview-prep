---
id: testing-async-code
title: A test that waits for API data passes locally but flakes in CI. How do you write async tests that don't flake?
alsoAsked: How do you test async code?
followUps:
  - q: What's the difference between `findBy` and `waitFor`?
    a: >-
      `findBy` is `getBy` plus `waitFor`: it retries until the element appears or the timeout (1000 ms by default) runs
      out. Use `waitFor` for other assertions, like a mock having been called. Keep a single assertion inside it and no
      side effects such as clicks, because the callback runs many times.
  - q: How do you test code that uses `setTimeout` or polling?
    a: >-
      Use fake timers instead of waiting real time: call `vi.useFakeTimers()` or `jest.useFakeTimers()`, trigger the
      action, advance the clock inside `act`, then assert. If the test also uses `userEvent`, create it with
      `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })` so its internal delays follow the fake clock. Restore
      real timers in `afterEach`.
  - q: The test only fails when the whole suite runs, never on its own. What does that tell you?
    a: >-
      Tests are leaking state into each other. Look for handlers overridden with `server.use` but never reset, fake
      timers left on, a store or query cache shared across tests, or promises still running when a test ends. Reset
      handlers and timers in `afterEach`, build fresh stores per test, and await everything a test starts.
difficulty: medium
tags: [testing, async]
order: 10
answer: >-
  I test async code using `async/await`, `findBy` queries, and `waitFor`. I avoid fixed delays because they make tests
  slow and flaky.
---

### Definition

Async testing means testing code that completes later, such as API calls, timers, promises, and delayed UI updates.

### Real-life scenario

A user list shows “Loading…” first, then displays users after API response.

### Example

```tsx
test("loads user after API call", async () => {
  render(<UserProfile />);

  expect(screen.getByText(/loading/i)).toBeInTheDocument();

  expect(await screen.findByText("Surya")).toBeInTheDocument();
});
```

### Useful async methods

- `findByText`
- `findByRole`
- `waitFor`
- `waitForElementToBeRemoved`

### Example with `waitFor`

```ts
await waitFor(() => {
  expect(screen.getByText("Success")).toBeInTheDocument();
});
```
