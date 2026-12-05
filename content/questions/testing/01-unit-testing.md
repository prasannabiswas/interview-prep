---
id: testing-unit-testing
title: In a React codebase, what counts as a unit test, and which parts of the app would you cover with them?
alsoAsked: What is unit testing?
followUps:
  - q: Should a unit test mock everything the unit depends on?
    a: >-
      No. Mock boundaries that are slow or outside your control, like the network, timers or the current date, and use
      real collaborators when they are pure and fast. Over-mocking ties the test to how the code is wired, so harmless
      refactors break tests while real bugs slip through.
  - q: What separates a good unit test from a weak one?
    a: >-
      A good one is fast, deterministic, tests one behaviour and has a name that says what should happen. It asserts
      outputs or visible effects rather than internals, so it only fails when behaviour changes. It also covers edge
      cases like empty input, zero and boundary values, not just the happy path.
  - q: Where do unit tests sit in the testing pyramid versus the testing trophy?
    a: >-
      The pyramid says many unit tests, fewer integration tests and a few E2E tests. Kent C. Dodds' testing trophy makes
      integration tests the biggest slice for front-end code, because rendering components together gives more
      confidence per test. In practice, unit tests suit pure logic like price calculations and reducers, while UI
      behaviour is better covered by integration tests.
difficulty: easy
tags: [testing]
order: 1
answer: >-
  Unit testing checks a small isolated piece of code. It helps catch bugs early and gives confidence that individual
  functions, components, or reducers work correctly.
---

### Definition

Unit testing means testing the smallest independent part of code, usually a function, hook, reducer, or small component.

### Real-life scenario

If you have a function that calculates cart total, you test only that function with different inputs.

### Example

```ts
function add(a: number, b: number): number {
  return a + b;
}

test("adds two numbers", () => {
  expect(add(2, 3)).toBe(5);
});
```
