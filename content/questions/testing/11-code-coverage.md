---
id: testing-code-coverage
title: Your manager wants 90% code coverage enforced in CI. What would you tell them about what that number means?
alsoAsked: What is code coverage?
followUps:
  - q: Which coverage metric do you look at first?
    a: >-
      Branch coverage, because it shows untested `if`/`else` paths and error handling. A line with a ternary counts as
      covered for line coverage even if only one side ran, so line coverage can look high while every error branch is
      untested.
  - q: If not a global percentage, how would you use coverage in CI?
    a: >-
      As a tool for spotting gaps rather than a target. Practical policies are failing only when coverage drops on
      changed code, or setting thresholds for critical modules like payments and pricing instead of the whole repo.
      Reviewers then look at uncovered lines in the PR diff and decide whether they matter.
  - q: How can a suite have high coverage and still miss bugs?
    a: >-
      Coverage only proves code ran, not that anything was checked; a test that renders a page with no assertions covers
      every line it touches. Mutation testing tools like Stryker change the code, for example flipping a condition, and
      check whether any test fails, which measures assertion quality more honestly.
difficulty: easy
tags: [testing, tooling]
order: 11
answer: >-
  Code coverage measures how much code is covered by tests. It is useful, but high coverage does not always mean good
  tests. The quality of assertions matters more than just percentage.
---

### Definition

Code coverage shows how much of the code is executed by tests.

### Types of coverage

- Statement coverage
- Branch coverage
- Function coverage
- Line coverage

### Real-life scenario

If your form has success and error cases, but tests only cover success, branch coverage will show that error logic is not tested.

### Example command

```bash
npm test -- --coverage
```

### Example output

```text
Statements: 85%
Branches: 70%
Functions: 80%
Lines: 85%
```
