---
id: nextjs-ssr-ssg-csr
title: For an e-commerce site, which pages would you render with SSG, ISR, SSR or CSR, and where does hydration fit in?
alsoAsked: SSR vs SSG vs CSR vs ISR, and where hydration fits
followUps:
  - q: Can one page mix these strategies?
    a: >-
      Yes. In the App Router a page can have a static shell with a dynamic part streamed in through `<Suspense>`, and
      Client Components can fetch more data after hydration. Next.js 16's Cache Components (Partial Prerendering) makes
      this explicit: static parts are prerendered, `"use cache"` parts are cached, and the rest streams at request time.
  - q: How does each choice show up in Core Web Vitals?
    a: >-
      SSG and ISR served from a CDN give the best TTFB and usually the best LCP. SSR adds server time to TTFB but shows
      content without waiting for JavaScript. CSR shows an empty shell until the bundle and data arrive, which hurts LCP
      and SEO. Heavy hydration work tends to show up as poor INP.
  - q: The price on a product page changes hourly but the stock count must be exact. How would you render it?
    a: >-
      Prerender the product details with ISR, using a `revalidate` time or on-demand revalidation when the price
      changes. Fetch the live stock at request time or on the client and stream it inside a Suspense boundary, so the
      exact number never blocks the rest of the page.
difficulty: medium
tags: [rendering, senior]
order: 5
answer: >-
  CSR renders in the browser after JavaScript loads. SSR renders fresh HTML on the server for each request, improving
  SEO and first content visibility. SSG creates static HTML during build. ISR updates static pages after deployment.
  Hydration makes server-rendered HTML interactive on the client. In Next.js, we choose based on freshness, SEO, and
  interactivity needs.
---

### Definition

These are different rendering strategies.

| Rendering | Full form | When HTML is generated | Best for |
| --- | --- | --- | --- |
| SSR | Server-Side Rendering | On every request | Dynamic data |
| SSG | Static Site Generation | At build time | Static content |
| ISR | Incremental Static Regeneration | At build time, then regenerated after a defined interval | Semi-dynamic content |
| CSR | Client-Side Rendering | In browser using JavaScript | Highly interactive client UI |

**Hydration** is not a rendering strategy: it is React attaching interactivity to server-rendered HTML.

Next.js supports a hybrid model where an app can combine SSR, SSG, and CSR depending on the page’s need.

### Real-life scenario

CSR suits admin panels, dashboards and highly interactive apps. SSR suits SEO pages, product pages and news pages. For an ecommerce app:

| Page | Best rendering |
| --- | --- |
| Home page | SSG |
| Product detail | SSG or ISR |
| User dashboard | SSR |
| Cart interaction | CSR |
| Admin table filters | CSR |

### CSR example

```tsx
"use client";

import { useEffect, useState } from "react";

type Product = {
  id: number;
  title: string;
};

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    async function loadProducts(): Promise<void> {
      const response = await fetch("/api/products");
      const data: Product[] = await response.json();
      setProducts(data);
    }

    loadProducts();
  }, []);

  return (
    <div>
      {products.map((product) => (
        <p key={product.id}>{product.title}</p>
      ))}
    </div>
  );
}
```
