---
id: performance-image-optimization
title: Images are most of your page weight on mobile. How would you cut it without hurting quality or layout?
alsoAsked: How do you optimize images?
followUps:
  - q: How do `srcset` and `sizes` work together?
    a: >-
      `srcset` lists the available files and their widths, and `sizes` tells the browser how wide the image will be
      displayed at each breakpoint. The browser combines that with the device pixel ratio to pick the smallest file that
      still looks sharp, before any CSS or layout is known. Without `sizes` it assumes `100vw` and often downloads a far
      larger file than needed.
  - q: How do you serve AVIF when some browsers can't decode it?
    a: >-
      Use a `<picture>` element with `<source type="image/avif">` and `<source type="image/webp">` before a JPEG `<img>`
      fallback, and the browser picks the first type it supports. Alternatively an image CDN can choose the format from
      the request's `Accept` header, and then the response must include `Vary: Accept` so caches don't serve AVIF to a
      browser that can't use it.
  - q: What does an image CDN give you over pre-generated files?
    a: >-
      It resizes, compresses and converts images on request from URL parameters and caches the results at the edge, so
      you don't build every size at deploy time. The trade-offs are cost per transformation and cache fragmentation, so
      limit it to a fixed set of widths rather than any size a URL asks for.
difficulty: medium
tags: [performance, responsive]
order: 9
answer: >-
  I optimize images by compressing them, using modern formats like WebP or AVIF, serving responsive sizes, lazy
  loading offscreen images, using CDN, and setting width and height to avoid layout shift.
note: >-
  Never put `loading="lazy"` on the hero or LCP image: it delays the most important paint. Lazy-load only images below the fold, and give the hero `fetchpriority="high"`.
---

### Definition

Image optimization means reducing image size while keeping acceptable quality and loading images in the right format and size.

### Real-life scenario

A 5 MB hero image can make a page slow. Converting it to WebP or AVIF and serving the correct size can greatly improve load speed.

### Practical ways

- Use WebP or AVIF
- Compress images
- Use responsive image sizes
- Lazy load below-the-fold images
- Set width and height
- Use CDN
- Preload important hero images
- Avoid using large images for small thumbnails

### HTML example

```html
<img
  src="/product.webp"
  width="400"
  height="400"
  alt="Product image"
  loading="lazy"
/>
```

### Responsive image example

```html
<img
  srcset="/image-400.webp 400w, /image-800.webp 800w"
  sizes="(max-width: 600px) 400px, 800px"
  src="/image-800.webp"
  alt="Responsive product"
/>
```
