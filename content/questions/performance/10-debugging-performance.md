---
id: performance-debugging
title: A page feels slow and nobody knows why. Walk me through how you'd find the bottleneck in Chrome DevTools.
alsoAsked: How do you debug frontend performance bottlenecks with Chrome DevTools?
followUps:
  - q: Your laptop is fast. How do you see what users on budget phones see?
    a: >-
      In the Performance panel, turn on CPU throttling (4x or 6x, or the calibrated mobile presets) and network
      throttling, and test in an incognito window so extensions don't add noise. For real numbers, profile an actual
      Android device over USB with remote debugging, since throttling only approximates slow hardware.
  - q: In a Performance trace, how do you spot layout thrashing?
    a: >-
      Look for long tasks full of alternating purple Layout or Recalculate Style blocks, often marked with a forced
      reflow warning that links to the responsible line of JavaScript. It happens when code writes a style and then
      reads a layout property like `offsetHeight`, again and again in a loop. Batch all the reads first, then all the
      writes.
  - q: Memory keeps growing as users navigate. How do you confirm a leak?
    a: >-
      In the Memory panel, take a heap snapshot, repeat the navigation a few times, take another, and compare them,
      looking for detached DOM nodes or object counts that keep rising. The retainers view shows what still holds a
      reference, which is usually an event listener, timer, subscription or global cache that was never cleaned up.
difficulty: medium
tags: [performance, tooling, senior]
order: 10
answer: >-
  I use the Network tab to inspect the waterfall, file sizes and API calls, the Performance tab to record a trace and
  find long tasks and rendering bottlenecks, Lighthouse for audit suggestions, the Memory tab for leaks, and the
  Coverage tab to find unused CSS and JavaScript. In React apps I add the React DevTools Profiler for unnecessary
  re-renders and a bundle analyzer for large dependencies.
---

### Definition

Chrome DevTools provides tools to analyze loading, rendering, JavaScript execution, memory usage, and network requests.

### Real-life scenario

If a page feels slow, DevTools helps find whether the issue is large JavaScript, slow API calls, render-blocking CSS, memory leak, or heavy re-renders.

### Tools to use

#### 1. Network tab

Check:

- Large JS/CSS files
- Slow API calls
- Image sizes
- Caching headers
- Waterfall blocking

#### 2. Performance tab

Check:

- Long tasks
- Main thread blocking
- Layout/recalculate style
- Paint time
- JavaScript execution

#### 3. Lighthouse tab

Run automated audits.

#### 4. Memory tab

Check memory leaks and detached DOM nodes.

#### 5. Coverage tab

Check unused JavaScript and CSS.

#### 6. React DevTools Profiler

Check unnecessary re-renders.

#### 7. Bundle analyzer

Find large dependencies and analyze bundle size.

### Process

1. Check network waterfall
2. Find large JS/CSS/images
3. Record performance trace
4. Find long tasks
5. Check unnecessary re-renders
6. Check memory growth
7. Analyze bundle size
