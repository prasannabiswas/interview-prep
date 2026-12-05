---
id: testing-snapshot-testing
title: Your PRs keep updating hundreds of snapshot lines that nobody reviews. When is snapshot testing actually worth it?
alsoAsked: Snapshot testing advantages and disadvantages
followUps:
  - q: How would you make snapshots more useful?
    a: >-
      Keep them small and targeted: snapshot a serialised value, an error message or a small presentational component,
      not a whole page. `toMatchInlineSnapshot()` keeps the expected output next to the test, so reviewers actually read
      it. Treat an unexpected diff as a real review item, not something to clear with `-u`.
  - q: How is visual regression testing different from snapshot testing?
    a: >-
      DOM snapshots compare markup, so they miss a CSS change that breaks the layout and flag harmless markup changes.
      Visual regression compares screenshots from a real browser, for example Playwright's `toHaveScreenshot()` or
      Chromatic with Storybook. It needs stable fonts, fixed data and the same browser and OS in CI, or tiny rendering
      differences cause false failures.
  - q: A snapshot includes today's date or a generated id and fails every day. How do you fix it?
    a: >-
      Make the output deterministic: freeze time with fake timers and `setSystemTime`, pass fixed ids and mock random
      values. For a field that genuinely varies, use a property matcher such as `toMatchSnapshot({ id:
      expect.any(String) })`.
difficulty: medium
tags: [testing]
order: 13
answer: >-
  Snapshot testing is useful for catching unexpected UI output changes, but it should not replace behavior testing.
  Large snapshots are hard to review and can create false confidence.
note: >-
  The doc's example used `react-test-renderer`, which is deprecated as of React 19. It now snapshots React Testing
  Library's `asFragment()` instead.
---

### Definition

Snapshot testing saves a rendered output and compares future output against it.

### Example

```tsx
import { render } from "@testing-library/react";

test("button snapshot", () => {
  const { asFragment } = render(<button>Save</button>);

  expect(asFragment()).toMatchSnapshot();
});
```

### Advantages

- Quick to write
- Good for detecting unexpected UI structure changes
- Useful for stable presentational components

### Disadvantages

- Snapshots become large
- Developers may update snapshots without checking
- Not good for testing behavior
- Can break often for harmless changes
- Low confidence if overused

### Real-life scenario

Snapshot testing is okay for a small icon component. It is not ideal for testing a complex form flow.
