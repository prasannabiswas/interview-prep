---
id: system-design-product-listing-page
title: Design a product listing page with thousands of products, filters and search. How do you make it fast and SEO-friendly?
alsoAsked: How would you optimize an ecommerce product listing page?
followUps:
  - q: Infinite scroll or pagination for a product listing?
    a: >-
      Paginated URLs like `?page=2` are better for SEO and sharing because crawlers and users can reach each page
      directly. Infinite scroll feels smooth on mobile but hides products from crawlers unless each chunk also has a
      crawlable URL, and makes returning to the same scroll position harder. A common compromise is a "Load more" button
      backed by real paginated URLs.
  - q: Filters live in the URL. How do you stop that from hurting SEO?
    a: >-
      Every filter combination creates a new URL, so decide which ones deserve indexing, such as category plus brand
      pages people actually search for. Give the rest a canonical link to the main category page or a `noindex` tag, so
      crawlers don't waste their budget on near-duplicate pages.
  - q: How do you keep the page responsive when users change filters quickly?
    a: >-
      Debounce text input, and cancel stale requests with `AbortController` so a slow old response can't overwrite newer
      results. Keep the previous results on screen with a light loading indicator instead of flashing skeletons. In
      React, `startTransition` or `useDeferredValue` keeps typing responsive while the list re-renders.
difficulty: hard
tags: [performance, seo, senior]
order: 17
answer: >-
  I would optimize a product listing page by using image optimization, CDN, pagination or virtualization, debounced
  search, cached filters, lazy loading, skeleton states, and SSR/SSG for SEO-critical pages.
---

### Key optimizations

- Use pagination or infinite scroll
- Virtualize large lists
- Optimize product images
- Use CDN
- Lazy load below-the-fold images
- Cache filters/categories
- Debounce search
- Use skeleton loaders
- Prefetch product detail pages
- Avoid unnecessary re-renders
- Use SEO-friendly rendering
