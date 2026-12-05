---
id: performance-cdn
title: Your servers are in the US but most users are in India. How does a CDN help, and what would you put on it?
alsoAsked: How do you use a CDN in frontend apps?
followUps:
  - q: You deployed a fix, but users still get the old file from the CDN. What went wrong?
    a: >-
      The edge cached the file under the same URL and keeps serving it until its TTL runs out. The robust fix is
      content-hashed file names, so every deploy produces new URLs and nothing needs invalidating. Files that must keep
      their URL, like HTML, need a short TTL or `no-cache` plus a CDN purge as part of the deploy.
  - q: Can a CDN cache HTML or API responses too?
    a: >-
      Yes, when the response is the same for many users. Use `s-maxage` to set the shared-cache lifetime, keep `private`
      on anything personalised, and make sure the cache key includes everything the response varies on. Caching one
      user's data and serving it to others is a serious data leak, so be conservative.
  - q: What does a CDN give you beyond caching?
    a: >-
      It terminates TLS close to the user, supports HTTP/2 and HTTP/3, and compresses responses with Brotli. Many also
      offer image resizing, edge functions, DDoS protection and a web application firewall in front of the origin, and
      absorb traffic spikes that would otherwise overload it.
difficulty: easy
tags: [performance, caching, networking]
order: 16
answer: >-
  A CDN improves frontend performance by serving static assets from geographically closer servers. I use it for
  images, JS, CSS, fonts, and static files. It reduces latency, improves caching, and decreases load on the origin
  server.
---

### Definition

A CDN, or Content Delivery Network, serves assets from servers close to the user’s location.

### Real-life scenario

If a user in India loads a website hosted in the US, assets may be slow. With a CDN, images, CSS, and JS can be served from a nearby edge server.

### What to put on CDN

- JavaScript bundles
- CSS files
- Images
- Fonts
- Videos
- Static HTML
- Downloadable files

### Benefits

- Faster asset delivery
- Lower server load
- Better global performance
- Improved availability
- Better caching

### Example asset URL

```html
<img src="https://cdn.example.com/images/product.webp" alt="Product">
```
