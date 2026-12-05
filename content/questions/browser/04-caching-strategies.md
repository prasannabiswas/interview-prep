---
id: browser-caching-strategies
title: Your hashed JS bundles and your API responses need very different caching. How would you set the headers for each?
alsoAsked: Explain browser caching strategies with examples
followUps:
  - q: What is the difference between `no-cache` and `no-store`?
    a: >-
      `no-cache` lets the browser store the response but requires it to revalidate with the server before every use,
      usually through `ETag` or `Last-Modified`, which costs a round trip but often returns a small `304 Not Modified`.
      `no-store` forbids storing it at all, which suits sensitive data like banking pages.
  - q: How does `ETag` revalidation work?
    a: >-
      The server sends an `ETag` that identifies this version of the response. When the cached copy goes stale, the
      browser sends that value in `If-None-Match`, and if nothing has changed the server replies `304 Not Modified` with
      no body, so the cached copy is reused. It saves bandwidth but still costs a request.
  - q: Why does the `Vary` header matter for caching?
    a: >-
      It tells caches which request headers change the response, so they keep separate copies. For example `Vary:
      Accept-Encoding` keeps gzip and Brotli versions apart. Leaving it out can serve the wrong variant, while varying
      on high-cardinality headers like `Cookie` or `User-Agent` wrecks the CDN hit rate.
difficulty: medium
tags: [caching, browser, networking, senior]
order: 4
answer: >-
  Browser caching stores assets or responses so future loads are faster. Static versioned assets can be cached
  long-term, while dynamic API data should use shorter cache times or validation with ETag.
note: >-
  `localStorage` is app-managed storage, not an HTTP cache: the browser never uses it to answer requests on its own. The real caching layers are the HTTP cache (`Cache-Control`, `ETag`), the CDN and service worker caches.
---

### Common caching strategies

- `Cache-Control`
- `ETag`
- `Last-Modified`
- Service Worker cache
- CDN cache
- Memory cache
- LocalStorage cache

### Static asset caching

```text
Cache-Control: public, max-age=31536000, immutable
```

Good for:

- `main.abc123.js`
- `logo.abc123.webp`

### API caching

```text
Cache-Control: private, max-age=60
```
