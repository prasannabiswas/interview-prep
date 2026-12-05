---
id: testing-mock-api-calls
title: When would you mock the network with MSW instead of mocking `fetch` or Axios directly?
alsoAsked: How do you mock API calls?
followUps:
  - q: How do you test an error response in one test without changing the shared handlers?
    a: >-
      Override the handler for that test with `server.use(http.get('/api/users', () => HttpResponse.json({ message:
      'fail' }, { status: 500 })))` and call `server.resetHandlers()` in `afterEach` so the override doesn't leak. For a
      network failure rather than an HTTP error, return `HttpResponse.error()`.
  - q: A component makes a request that no handler covers. How would you find out?
    a: >-
      Start the server with `server.listen({ onUnhandledRequest: 'error' })` so any unmocked request fails the test
      loudly instead of only printing a warning, which is the default. It also catches URL typos and calls you forgot
      existed.
  - q: How do you know your mocks still match the real API?
    a: >-
      Mocks drift silently when the backend renames a field. Build handlers and fixtures from the OpenAPI schema or
      shared TypeScript types, and back them with contract tests (for example with Pact) or a small set of E2E tests
      against the real API.
difficulty: medium
tags: [testing, networking]
order: 7
answer: >-
  I mock API calls so tests are stable and independent of backend availability. For simple cases, I mock `fetch` or
  Axios. For realistic tests, I prefer MSW because it mocks requests at the network level.
note: >-
  Updated the MSW handler to the v2 API (`http` and `HttpResponse`). The doc's `rest.get(..., (req, res, ctx) => ...)`
  form is MSW v1 and was removed in v2.
---

### Definition

Mocking API calls means replacing real API requests with fake responses during testing.

### Real-life scenario

While testing a user table, we should not depend on real backend data. We mock the API response.

### Example using `jest.fn`

```ts
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () =>
      Promise.resolve([
        { id: 1, name: "Surya" },
        { id: 2, name: "Rahul" },
      ]),
  } as Response)
);
```

Component test:

```tsx
test("renders users from API", async () => {
  render(<UserTable />);

  expect(await screen.findByText("Surya")).toBeInTheDocument();
  expect(await screen.findByText("Rahul")).toBeInTheDocument();
});
```

### Better approach

Use **MSW**, Mock Service Worker, for realistic API mocking.

```ts
import { http, HttpResponse } from "msw";

export const handlers = [
  http.get("/api/users", () => {
    return HttpResponse.json([
      { id: 1, name: "Surya" },
      { id: 2, name: "Rahul" },
    ]);
  }),
];
```
