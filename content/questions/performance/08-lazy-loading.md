---
id: performance-lazy-loading
title: On a product page, what would you lazy load, and how do you do it for images and React components?
alsoAsked: What is lazy loading?
followUps:
  - q: Is it ever harmful to add `loading="lazy"` to an image?
    a: >-
      Yes, on the hero or any image likely to be the LCP element. The browser waits until layout to know whether a lazy
      image is near the viewport, so the download starts late and LCP gets worse. Keep above-the-fold images eager and
      add `fetchpriority="high"` to the main one.
  - q: How does native `loading="lazy"` decide when to fetch?
    a: >-
      The browser starts the download when the image comes within a distance threshold of the viewport, not when it
      becomes visible, so it is usually ready by the time the user scrolls to it. The threshold varies by browser and
      connection speed. Always set `width` and `height` so the reserved space prevents layout shift.
  - q: What happens if a `React.lazy` chunk fails to load?
    a: >-
      The import rejects and the error goes to the nearest error boundary, because `Suspense` only handles the loading
      state. Without a boundary, a flaky network or a deploy that removed old chunks breaks the whole tree. Wrap lazy
      sections in an error boundary that shows a fallback with a reload option.
difficulty: easy
tags: [performance, senior]
order: 8
answer: >-
  Lazy loading delays loading non-critical resources until they are needed. It improves initial load speed by reducing
  the amount of JavaScript, images, and assets loaded upfront. In React, we lazy load components with `React.lazy`; in
  HTML, we can lazy load images and iframes using `loading="lazy"`.
---

### Definition

Lazy loading means loading resources only when they are needed instead of loading everything at the start.

### Real-life scenario

A modal, chart, image, video player, or admin panel does not need to load on the first page render. It can be loaded when the user opens it.

### Image lazy loading

```html
<img src="/product.webp" alt="Product" loading="lazy">
```

The same `loading="lazy"` attribute works on `<iframe>` elements.

### React component lazy loading

```tsx
import React, { lazy, Suspense, useState } from "react";

const Modal = lazy(() => import("./Modal"));

export default function Page() {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  return (
    <div>
      <button onClick={() => setIsOpen(true)}>Open Modal</button>

      {isOpen && (
        <Suspense fallback={<p>Loading modal...</p>}>
          <Modal />
        </Suspense>
      )}
    </div>
  );
}
```
