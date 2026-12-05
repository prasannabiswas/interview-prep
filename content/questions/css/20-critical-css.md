---
id: css-critical-css
title: How would you get the above-the-fold part of a page painting before the full stylesheet has loaded?
alsoAsked: What is critical CSS?
followUps:
  - q: How do you load the rest of the CSS without blocking rendering?
    a: >-
      A common pattern is `<link rel="stylesheet" href="rest.css" media="print" onload="this.media='all'">`: a print
      stylesheet does not block rendering, and the `onload` switches it on once downloaded. Add a normal `<link>`
      inside `<noscript>` for users without JavaScript.
  - q: What are the downsides of inlining critical CSS?
    a: >-
      Inlined CSS cannot be cached separately, so it is re-sent with every HTML response, and it has to stay small,
      often within the first ~14 KB of HTML so it arrives in the first round-trip. It must be regenerated when the
      design changes, and if it misses styles, the page shifts or flashes when the full CSS arrives.
  - q: How do you generate critical CSS in practice?
    a: >-
      Tools such as Critical or Penthouse load the page in a headless browser at chosen viewport sizes and extract the
      rules used above the fold. Splitting CSS per route often matters as much, because each page then downloads less
      in the first place. Measure with Lighthouse or WebPageTest before and after, since a badly extracted set can
      cause layout shift.
difficulty: hard
tags: [performance, browser]
order: 20
answer: >-
  Critical CSS is the CSS needed to render the initially visible part of a page. It improves perceived performance by
  loading above-the-fold styles early and delaying non-critical CSS.
note: >-
  Critical CSS mainly speeds up First Contentful Paint and often LCP. FCP is not itself a Core Web Vital; the Core Web Vitals are LCP, INP and CLS.
---

### Definition

Critical CSS is the minimum CSS required to render the visible part of the page above the fold.

### Real-life scenario

When a user opens a webpage, the top visible section should load quickly. Critical CSS helps show that part without waiting for the full CSS file.

### Example

For a homepage, critical CSS may include:

```css
body {
  margin: 0;
  font-family: Arial, sans-serif;
}

.header {
  height: 64px;
}

.hero {
  min-height: 600px;
  display: flex;
  align-items: center;
}
```

Non-critical CSS like footer, below-page cards, or modal styles can load later.

### Why it matters

Without critical CSS, the browser may wait for a large CSS file before painting the page.

With critical CSS:

- Above-the-fold content appears faster.
- Page feels faster.
- Core Web Vitals improve.
