---
id: testing-integration-testing
title: How would you integration-test a login form, and how is that different from unit-testing its pieces?
alsoAsked: What is integration testing?
followUps:
  - q: Where do you mock in an integration test?
    a: >-
      At the network edge. Render the real form, validation and state, and let MSW answer the login request, so
      everything inside the app runs for real. Mocking your own hooks or child components shrinks the test back to a
      unit test and hides wiring bugs.
  - q: What should the test assert after a successful and a failed login?
    a: >-
      What the user would notice. On success, the welcome text or dashboard heading appears, or the router lands on the
      new screen. On failure, return a 401 from the mock and assert the error message shows and the button is usable
      again. Avoid asserting that some internal `setUser` function was called.
  - q: Your integration suite is getting slow. What do you look at?
    a: >-
      Look for heavy setup repeated in every test, like full app providers or large fixtures, and give each test only
      what it needs. Check for `findBy` queries waiting on something that never appears, since each only fails after its
      timeout (1000 ms by default). Also look for real timers or artificial delays that fake timers could replace.
difficulty: easy
tags: [testing, forms]
order: 2
answer: >-
  Integration testing verifies that multiple units work together. In frontend, this usually means testing components
  with forms, API mocks, state updates, and user interactions together.
---

### Definition

Integration testing checks whether multiple parts of the application work correctly together.

### Real-life scenario

A login form has input fields, validation, API call, loading state, error handling, and redirect. Testing the full login behavior is integration testing.

### Example

```tsx
test("submits login form successfully", async () => {
  render(<LoginForm />);

  await userEvent.type(screen.getByLabelText(/email/i), "test@example.com");
  await userEvent.type(screen.getByLabelText(/password/i), "password123");

  await userEvent.click(screen.getByRole("button", { name: /login/i }));

  expect(await screen.findByText(/welcome/i)).toBeInTheDocument();
});
```
