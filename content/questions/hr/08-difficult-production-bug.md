---
id: hr-difficult-production-bug
title: Tell me about the hardest production bug you've fixed. How did you find the root cause and stop it coming back?
alsoAsked: Tell me about a difficult production bug you solved recently
followUps:
  - q: How did you rule out other causes, such as a slow API?
    a: >-
      Explain the evidence that pointed to the real cause. For a memory leak, for example, the Network tab shows
      normal response times while the Memory tab shows the heap growing after each navigation and not dropping after
      garbage collection. Comparing heap snapshots before and after navigating shows what is being retained, such as
      detached DOM nodes or listeners.
  - q: How did you verify the fix before and after release?
    a: >-
      Reproduce the problem with fixed steps first, for example navigating between pages [number] times and recording
      heap size, then repeat the same steps with the fix and check memory stays flat. Add a regression test where
      possible, such as one that unmounts the component and asserts the interval and listener were removed, and watch
      production metrics or error reports after release.
  - q: What did you learn from it, and did it change how the team works?
    a: >-
      Give one concrete lesson and what changed afterwards, for example: "Every `useEffect` that subscribes to
      something must return a cleanup function, and [we added this to our code-review checklist]." If your team added
      a lint rule, test or alert because of the bug, mention it, as it shows impact beyond the fix itself.
difficulty: medium
tags: [behavioural, monitoring, senior]
order: 8
answer: >-
  Users reported that the dashboard became slow after keeping it open for a long time. Using the Chrome DevTools Memory
  tab, I saw memory kept increasing after navigating between pages; an event listener and an interval created inside a
  React component were not cleaned up on unmount. I added cleanup logic inside useEffect, cleared the interval, removed
  the event listener, and added tests to prevent regression. After deployment, memory usage became stable.
---

### How to answer

Use the STAR format:

- **S**ituation
- **T**ask
- **A**ction
- **R**esult

Pick a real bug if possible. Explain how you reproduced it, debugged it, found the root cause, fixed it, and prevented it from happening again.

### Sample answer

In one production issue, users reported that the dashboard became slow after keeping it open for a long time.

I investigated using Chrome DevTools Memory tab and noticed memory kept increasing after navigating between pages. The issue was caused by an event listener and interval that were created inside a React component but not cleaned up on unmount.

I fixed it by adding cleanup logic inside useEffect, clearing the interval, removing the event listener, and adding tests to prevent regression.

After deployment, memory usage became stable and the dashboard no longer slowed down during long sessions.
