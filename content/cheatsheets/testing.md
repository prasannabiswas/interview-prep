| Topic | One-line answer |
| --- | --- |
| Unit testing | Tests small isolated logic like functions, reducers, hooks, or simple components. |
| Integration testing | Tests multiple parts working together. |
| End-to-end testing | Tests full user journeys in a real browser. |
| Jest | Test runner, assertions, mocks, coverage. |
| React Testing Library | Tests React UI from the user’s perspective. |
| Cypress and Playwright | Used for E2E testing. Playwright is stronger for cross-browser testing. |
| Mock API | Use mocked `fetch`, Axios mock, or MSW. |
| Test hooks | Use `renderHook` and `act`. |
| Test forms | Type input, submit form, check validation and success/error states. |
| Async tests | Use `findBy`, `waitFor`, and `async/await`. |
| Coverage | Shows how much code runs during tests, but quality matters more than percentage. |
| Do not unit test | Third-party libraries, framework internals, implementation details, and simple static markup. |
| Snapshot | Useful for stable UI structure, but bad when overused. |
| Redux | Test reducers, selectors, thunks, and connected components with a test store. |
| User interactions | Use `userEvent` and assert what appears on screen. |
