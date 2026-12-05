---
id: testing-end-to-end-testing
title: What does an end-to-end test catch that unit and integration tests can't, and which flows would you cover with it?
alsoAsked: What is end-to-end testing?
followUps:
  - q: Why not test everything end to end?
    a: >-
      E2E tests are the slowest and most expensive to maintain, and a failure can come from the UI, the API, test data
      or the network, so they are harder to debug. Keep them for a handful of critical journeys like login, checkout and
      payment, and push edge cases down to integration and unit tests.
  - q: How do you keep E2E tests from interfering with each other's data?
    a: >-
      Each test creates the data it needs, usually through an API call or seed in a fixture, using unique values so
      parallel workers don't collide. No test should depend on data another test created. For login, save an
      authenticated `storageState` once in a setup project and reuse it instead of logging in through the UI in every
      test.
  - q: An E2E test passes locally but fails in CI one run in ten. What do you check first?
    a: >-
      Open the Playwright trace from the failed retry (`trace: 'on-first-retry'`) to see the page at the moment it
      failed. Common causes are fixed `waitForTimeout` sleeps, reading a value once and asserting it with a plain
      `expect`, shared test data, and animations. Replace them with web-first assertions like `await
      expect(locator).toBeVisible()`, which retry until the condition holds.
difficulty: easy
tags: [testing, tooling]
order: 3
answer: >-
  End-to-end testing checks the application from the user’s point of view. It validates complete flows like login,
  checkout, search, and form submission across frontend and backend.
note: >-
  The Playwright example uses `page.locator(...).fill()` and `.click()`. Playwright's docs now discourage the older
  page-level shortcuts `page.fill()` and `page.click()` in favour of locators.
---

### Definition

End-to-end testing tests the complete user journey in a real or browser-like environment.

### Real-life scenario

Testing this full flow:

```text
Open website → Login → Go to dashboard → Add product → Logout
```

### Example with Playwright

```ts
import { test, expect } from "@playwright/test";

test("user can login and see dashboard", async ({ page }) => {
  await page.goto("http://localhost:3000/login");

  await page.locator("input[name='email']").fill("test@example.com");
  await page.locator("input[name='password']").fill("password123");

  await page.locator("button[type='submit']").click();

  await expect(page.getByText("Dashboard")).toBeVisible();
});
```
