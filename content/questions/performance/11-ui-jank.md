---
id: performance-ui-jank
title: Scrolling your dashboard stutters and typing lags. What causes that jank, and how would you fix it?
alsoAsked: What causes UI jank?
followUps:
  - q: What is the frame budget, and how does it relate to long tasks?
    a: >-
      At 60 Hz each frame has about 16.7 ms for JavaScript, style, layout and paint, so your code realistically gets
      around 10 ms. A task over 50 ms counts as a long task, and while it runs the browser cannot paint or respond to
      input, which shows up as dropped frames and poor INP.
  - q: How do you break up a long task without moving it to a worker?
    a: >-
      Process the work in chunks and yield to the main thread between them, with `scheduler.yield()` where supported or
      `setTimeout` as a fallback, so the browser can paint and handle input in between. In React, `startTransition` or
      `useDeferredValue` lets urgent updates like typing render first while the expensive update can be interrupted.
  - q: When would you move work to a Web Worker, and what are the limits?
    a: >-
      Use a worker for CPU-heavy work that doesn't need the DOM, such as parsing a large file, filtering a big dataset
      or processing images. Workers cannot touch the DOM, and data sent with `postMessage` is copied, which itself takes
      time for large objects unless you transfer an `ArrayBuffer`. For small, frequent tasks the messaging overhead can
      outweigh the gain.
difficulty: hard
tags: [performance, rendering, senior]
order: 11
answer: >-
  UI jank happens when the browser’s main thread is too busy to render frames smoothly. I reduce it by splitting heavy
  work, using virtualization, avoiding expensive re-renders, optimizing animations, and moving heavy computation to Web
  Workers.
---

### Meaning

UI jank means the interface feels laggy, stuck, or not smooth.

### Common causes

- Heavy JavaScript on main thread
- Large DOM updates
- Expensive animations
- Too many re-renders
- Large images
- Layout thrashing
- Blocking API processing
