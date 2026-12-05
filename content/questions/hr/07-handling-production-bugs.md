---
id: hr-handling-production-bugs
title: A user reports a bug in production. Walk me through what you do, from the first report to the fix going live.
alsoAsked: How did you handle production bugs?
followUps:
  - q: How do you decide whether a bug needs a hotfix now or can wait for the next release?
    a: >-
      Judge it by impact: how many users are affected, whether a core flow such as login, payment or form submission
      is broken, and whether there is a workaround. Security issues, data loss and blocked core flows get a hotfix;
      cosmetic or rare issues go into the normal sprint. Agree the priority with your lead or product owner instead of
      deciding alone.
  - q: What if you cannot reproduce the bug locally?
    a: >-
      Collect more context before guessing: the exact browser and device, user role, the data involved, console and
      network logs, and reports from an error-monitoring tool such as [Sentry or similar]. Try to reproduce it on
      staging or a production build, because minified code, feature flags and real data often behave differently from
      local development. If needed, add targeted logging and release it to catch the next occurrence.
  - q: How do you make sure the same bug does not come back?
    a: >-
      Add a test that fails without the fix, such as a unit test or an end-to-end test for the affected flow, and
      check related code for the same pattern. Where it helps, add validation, better error handling or an alert, and
      share the root cause with the team so the pattern is avoided elsewhere.
difficulty: medium
tags: [behavioural, monitoring]
order: 7
answer: >-
  I first understand the impact and priority, then reproduce the issue using the same steps, browser, device, user
  role, or data condition. I check console errors, network requests, API responses, and recent code changes to find the
  root cause, make the smallest safe fix, and test the affected flow. After deployment, I monitor the fix and add
  prevention such as validation, better error handling, test cases, or logging.
---

### Strong answer

When handling production bugs, I first try to understand the impact and priority. Then I reproduce the issue using the same steps, browser, device, user role, or data condition.

After reproducing it, I check browser console errors, network requests, API responses, and recent code changes. Once I identify the root cause, I make the smallest safe fix, test it locally, and verify the affected flow.

After deployment, I monitor the fix and also think about prevention, such as adding validation, better error handling, test cases, or logging.

### Step-by-step answer

1. Understand impact
2. Reproduce the issue
3. Check console/network/API response
4. Identify root cause
5. Fix safely
6. Test affected and related flows
7. Deploy and monitor
8. Add prevention if needed
