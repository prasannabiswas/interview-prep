---
id: performance-lcp-inp-cls
title: Your product page fails LCP, INP and CLS. What does each metric measure, and how would you fix it?
alsoAsked: Explain LCP, FID/INP, and CLS
followUps:
  - q: How do you find the LCP element and why it is late?
    a: >-
      The DevTools Performance panel marks the LCP element, and the attribution build of `web-vitals` reports it from
      real users. Then break LCP into its parts. Time to first byte, resource load delay, resource load duration and
      element render delay tell you whether to fix the server, late discovery (such as a lazy-loaded or CSS-background
      hero), file size, or render-blocking work.
  - q: An "Add to Cart" click takes 400 ms to update the UI. How do you bring INP down?
    a: >-
      Record the interaction in the Performance panel and find the long task behind it. INP includes the input delay,
      the handler's processing time and the time until the next paint, so update the button first and defer non-urgent
      work with `scheduler.yield()` where supported, `setTimeout` or React's `startTransition`. Move heavy computation
      to a Web Worker and avoid re-rendering large trees on every click.
  - q: Which layout shifts don't count toward CLS?
    a: >-
      Shifts within 500 ms of a user input such as a click, tap or key press are excluded, so expanding an accordion on
      tap is fine. Movement done with `transform` does not shift layout at all. CLS is the largest burst of shifts over
      the page's whole life, so ads or banners that load in while the user scrolls still count.
difficulty: medium
tags: [performance, rendering]
order: 4
answer: >-
  LCP measures loading speed of the main visible content. FID was the old first-interaction delay metric, but INP has
  replaced it and measures overall interaction responsiveness. CLS measures unexpected layout shifts.
note: >-
  For an LCP image that is already in the HTML, add `fetchpriority="high"` first; `<link rel="preload">` matters most when the image is discovered late, such as a CSS background or a JS-rendered image.
---

### LCP: Largest Contentful Paint

#### Definition

LCP measures how long it takes for the largest visible content element to appear on the screen. This is usually a hero image, banner, heading, or large text block.

#### Real-life scenario

On a product page, the main product image is often the LCP element. If that image loads slowly, the page feels slow.

#### How to improve LCP

- Optimize hero image
- Use CDN
- Preload important image/font
- Reduce server response time
- Avoid render-blocking CSS/JS
- Use SSR/SSG where useful

```html
<link rel="preload" as="image" href="/hero.webp">
```

### FID: First Input Delay

#### Definition

FID measured the delay between a user’s first interaction and the browser’s ability to respond. However, **INP replaced FID as a Core Web Vital in March 2024**.

#### Interview note

Some interviewers may still say FID because older materials mention it. You should say:

> FID was the older responsiveness metric. Now INP is used.

### INP: Interaction to Next Paint

#### Definition

INP measures how responsive the page is across user interactions, not just the first one. It checks whether clicks, taps, and keyboard interactions update the UI quickly.

#### Real-life scenario

If a user clicks “Add to Cart” and the button freezes for 2 seconds, INP will be poor.

#### How to improve INP

- Reduce long JavaScript tasks
- Split heavy work
- Avoid unnecessary re-renders
- Use web workers for heavy computation
- Debounce expensive input handlers
- Optimize event handlers

### CLS: Cumulative Layout Shift

#### Definition

CLS measures unexpected layout movement during page load.

#### Real-life scenario

A user is about to click “Buy Now”, but an image loads above and pushes the button down. The user clicks the wrong button. That is bad CLS.

#### How to improve CLS

- Set width and height for images
- Reserve space for ads and banners
- Avoid injecting content above existing content
- Use `font-display` properly

```html
<img src="/product.webp" width="400" height="400" alt="Product">
```
