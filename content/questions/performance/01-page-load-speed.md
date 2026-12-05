---
id: performance-page-load-speed
title: Users say your product page loads slowly on mobile. Which levers would you pull to make it faster?
alsoAsked: How do you improve page load speed?
followUps:
  - q: How do you decide which of those fixes to do first?
    a: >-
      Measure before changing anything. Field data from CrUX or your own RUM shows which metric is actually poor at the
      75th percentile, and a Lighthouse run plus the DevTools Network and Performance panels show why. A slow TTFB
      points to the server or CDN, a late LCP image to image priority or size, and long tasks to too much JavaScript.
  - q: What makes a resource render-blocking, and how do you fix it?
    a: >-
      Stylesheets in the `<head>` block rendering until they are downloaded and parsed, and classic `<script>` tags
      without `defer` or `async` block the HTML parser while they download and run. Add `defer` (or use `type="module"`)
      for app scripts, inline the small critical CSS, and load non-critical CSS and third-party scripts later.
  - q: Would you preload every important asset?
    a: >-
      No. Preloads compete for bandwidth, so preloading too much can delay the resource that really matters. Preload
      only what the browser discovers late, such as a critical web font or a hero image set in CSS, and use
      `fetchpriority="high"` on an LCP `<img>` that is already in the HTML.
difficulty: medium
tags: [performance, caching]
order: 1
answer: >-
  I improve page load speed by reducing bundle size, optimizing images, lazy loading non-critical components, using
  caching and CDN, removing unused CSS/JS, minimizing render-blocking resources, and improving API response handling.
note: >-
  The code samples in this deck drop the doc's `: JSX.Element` return types. React 19 removed the global `JSX`
  namespace, so those annotations no longer compile in a fresh React app, and component return types are optional anyway.
---

### Definition

Page load speed means how quickly the browser can download, parse, render, and make a page usable.

### Real-life scenario

For an ecommerce page, if the product image, price, and “Buy Now” button load slowly, users may leave before buying.

### Practical ways

1. Reduce JavaScript bundle size
2. Lazy load heavy components
3. Optimize images
4. Use CDN
5. Minify CSS and JS
6. Remove unused code
7. Use caching
8. Reduce API calls
9. Use server-side rendering or static generation where useful
10. Preload important assets

### Example: lazy load a heavy React component

```tsx
import React, { Suspense, lazy } from "react";

const HeavyChart = lazy(() => import("./HeavyChart"));

export default function Dashboard() {
  return (
    <div>
      <h1>Dashboard</h1>

      <Suspense fallback={<p>Loading chart...</p>}>
        <HeavyChart />
      </Suspense>
    </div>
  );
}
```
