---
id: performance-slow-react-app
title: Your React app takes 8 seconds to become usable on mobile. Walk me through how you'd diagnose and fix it.
alsoAsked: How would you optimize a slow-loading React app?
followUps:
  - q: How do you prove your changes actually helped?
    a: >-
      Record a baseline first, in lab tests with fixed device and network settings (Lighthouse or WebPageTest) and in
      field data at the 75th percentile. Ship changes one at a time where you can and compare. CrUX is a 28-day rolling
      window, so your own RUM shows the effect much sooner.
  - q: When does `React.memo` or `useMemo` not help?
    a: >-
      When the props change on every render anyway, for example a new object, array or inline function created by the
      parent, so the comparison always fails and only adds cost. Memoization also does nothing for slow loading caused
      by a big bundle or a slow API. Confirm with the React Profiler that a component re-renders often and is expensive
      before memoizing; with React Compiler enabled, much of this is automatic.
  - q: Would moving to SSR or SSG fix a slow React SPA?
    a: >-
      It can make content appear sooner, since the HTML arrives already rendered and LCP no longer waits for the bundle.
      But the page is not interactive until hydration finishes, so a huge bundle still delays interactions and hurts
      INP. SSR also adds server cost and can raise TTFB, so it complements cutting JavaScript rather than replacing it.
difficulty: hard
tags: [performance, senior]
order: 12
answer: >-
  I would first measure the problem, then reduce JS bundle size, optimize images, lazy load non-critical components,
  cache API data, use CDN, remove unused code, and optimize rendering with memoization and virtualization.
---

### Steps

1. Measure first using Lighthouse and DevTools
2. Reduce bundle size
3. Lazy load routes/components
4. Optimize images
5. Use CDN
6. Remove unused dependencies
7. Improve API loading
8. Add caching
9. Avoid unnecessary re-renders
10. Use SSR/SSG if needed
