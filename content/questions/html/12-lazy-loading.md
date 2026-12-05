---
id: html-lazy-loading
title: A listing page loads 100 images up front. How would you lazy-load them in plain HTML, and what does it buy you?
alsoAsked: What is lazy loading in HTML?
followUps:
  - q: Should the hero image at the top of the page be lazy-loaded?
    a: >-
      No. A lazy image waits until layout confirms it is near the viewport, so lazy-loading an above-the-fold image
      delays it and usually hurts Largest Contentful Paint. Load it eagerly, and add `fetchpriority="high"` if it is
      the LCP element so the browser fetches it ahead of other images.
  - q: Why do lazy-loaded images often cause layout shift, and how do you prevent it?
    a: >-
      Until the image arrives the browser does not know its size, so content below jumps when it loads, which hurts
      Cumulative Layout Shift. Set `width` and `height` attributes, which browsers turn into an aspect ratio before
      the file loads, or give the image or its container a CSS `aspect-ratio`.
  - q: When would you still use `IntersectionObserver` instead of `loading="lazy"`?
    a: >-
      When you need control the attribute does not give: lazy-loading CSS background images or whole components,
      tuning how early loading starts, triggering infinite scroll, or starting an animation when something scrolls
      into view. For ordinary images and iframes, the native attribute is simpler and needs no JavaScript.
difficulty: easy
tags: [performance]
order: 12
answer: >-
  Lazy loading delays loading images or iframes until they are needed. It improves initial page load time, reduces
  bandwidth usage, and improves performance.
---

### Definition

Lazy loading means loading resources only when they are needed, usually when they come near the viewport.

### Real-life scenario

If a page has 100 images, loading all images immediately makes the page slow. Lazy loading loads images only when the user scrolls near them.

### Example

```html
<img
  src="product.jpg"
  alt="Product image"
  loading="lazy"
>
```

### For iframe

```html
<iframe
  src="https://example.com"
  loading="lazy"
></iframe>
```
