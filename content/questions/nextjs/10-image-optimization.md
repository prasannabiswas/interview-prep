---
id: nextjs-image-optimization
title: Lighthouse flags your hero image for slow LCP and layout shift. How would you fix that with `next/image`?
alsoAsked: How do you optimize images in Next.js?
followUps:
  - q: What does the `sizes` prop do, and when do you need it?
    a: >-
      For responsive images (`fill`, or CSS that resizes the image) `sizes` tells the browser how wide the image will
      display at each breakpoint, such as `(max-width: 768px) 100vw, 33vw`. Next.js then generates a full `srcset` so
      the browser downloads the smallest file that fits. Without it a `fill` image assumes `100vw`, and phones can
      download a far larger file than needed.
  - q: How do you use `next/image` when you don't know the image's dimensions?
    a: >-
      Use `fill` inside a parent with `position: relative` and a fixed size or aspect ratio, and control cropping with
      `object-fit`. For local files, a static import (`import hero from './hero.jpg'`) gives width and height
      automatically and lets you use `placeholder="blur"` without a manual data URL.
  - q: Images from your CDN fail with an error that the hostname is not configured. Why?
    a: >-
      Next.js only optimises remote images from hosts listed in `images.remotePatterns`, so the image optimiser cannot
      be used to process arbitrary URLs. Add a pattern scoped as tightly as you can (protocol, hostname and path) rather
      than a broad wildcard.
difficulty: medium
tags: [performance]
order: 10
answer: >-
  I use the `next/image` component, define width and height to avoid layout shift, use `preload` (formerly `priority`)
  for above-the-fold images, use lazy loading for normal images, configure remote image domains, and provide
  meaningful `alt` text.
note: >-
  Updated for Next.js 16: the `priority` prop is deprecated. Use `preload` for the same preloading behaviour, or
  `loading="eager"` if you only need to turn off lazy loading.
  For remote images use `images.remotePatterns`; the older `images.domains` setting is deprecated.
---

### Definition

Next.js provides an Image component for automatic image optimization. Official docs mention benefits like serving correctly sized images, modern formats like WebP, preventing layout shift, lazy loading, and resizing images on demand.

### Real-life scenario

If your ecommerce app has large product images, loading raw images can slow the page. Next.js Image helps serve optimized images based on device size.

### Example

```tsx
import Image from "next/image";

export default function ProfileImage() {
  return <Image src="/profile.jpg" alt="User profile" width={300} height={300} preload />;
}
```

### Remote image config

```ts title="next.config.ts"
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "example.com",
      },
    ],
  },
};

export default nextConfig;
```
