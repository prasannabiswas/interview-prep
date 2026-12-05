---
id: nextjs-performance
title: Your Next.js product page has poor Core Web Vitals. What would you check first, and what would you change?
alsoAsked: How do you improve performance in Next.js?
followUps:
  - q: How do you find out what is bloating the client bundle?
    a: >-
      Run a bundle analyzer to see which modules end up in each route's client JavaScript. The usual culprits are a
      `"use client"` directive high up that pulls a whole page into the bundle, heavy libraries (charts, editors, icon
      packs) imported for one feature, and code only needed after an interaction, which should be loaded with
      `next/dynamic`.
  - q: How do fonts and third-party scripts hurt performance, and what does Next.js give you for them?
    a: >-
      `next/font` downloads fonts at build time and self-hosts them, so there is no runtime request to Google, and it
      sets fallback font metrics to reduce layout shift. `next/script` with `strategy="lazyOnload"` keeps analytics and
      chat widgets from competing with your own code during load.
  - q: What does streaming with `loading.tsx` improve, and what does it not fix?
    a: >-
      It sends the layout and a fallback immediately while slow data streams in, so the page feels faster and the shell
      is usable sooner. It does not make the slow query faster, and a fallback that is a different size from the final
      content causes layout shift, so size skeletons to match.
difficulty: hard
tags: [performance, rendering]
order: 17
answer: >-
  I improve Next.js performance by using Server Components, choosing the right rendering strategy, optimizing images
  with `next/image`, using ISR or caching, reducing client-side JavaScript, lazy-loading heavy components, avoiding
  hydration mismatches, paginating large data, and analyzing bundle size.
note: >-
  `next/dynamic` with `ssr: false` is only allowed inside a Client Component (a file with `"use client"`). In a Server
  Component it is a build error.
---

### Definition

Next.js performance improvement means reducing JavaScript, optimizing rendering, caching pages/data, optimizing images/fonts/scripts, and using the correct rendering strategy. Next.js highlights built-in optimizations like Image, Font, and Script optimization, plus server/client rendering and ISR.

### Real-life scenario

For an ecommerce website, performance directly affects SEO, conversion rate, and user experience. A slow product page can reduce sales.

### Practical checklist

#### 1. Use Server Components by default

```tsx
export default async function ProductPage() {
  const data = await fetch("https://dummyjson.com/products/1");
  const product = await data.json();

  return <h1>{product.title}</h1>;
}
```

Use Client Components only when needed.

#### 2. Use `next/image`

```tsx
import Image from "next/image";

<Image src="/product.jpg" alt="Product" width={500} height={500} />;
```

This helps with image size, lazy loading, and layout stability.

#### 3. Use ISR for semi-dynamic pages

```ts
fetch("https://api.example.com/products", {
  next: {
    revalidate: 60,
  },
});
```

#### 4. Avoid unnecessary Client Components

Do not put `"use client"` at the top of large pages unless required.

#### 5. Dynamic import heavy components

```tsx
"use client";

import dynamic from "next/dynamic";

const Chart = dynamic(() => import("./Chart"), {
  ssr: false,
});
```

#### 6. Use pagination instead of rendering huge lists

```ts
const pageSize = 10;
const page = 1;
```

#### 7. Cache data properly

Use static rendering, ISR, or server-side cache depending on freshness need.

#### 8. Avoid hydration errors

Do not use `Date`, `Math.random`, `window`, or `localStorage` directly in server-rendered markup.
