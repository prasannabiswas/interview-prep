---
id: browser-url-to-page
title: Walk me through what happens between typing a URL and seeing the page.
alsoAsked: What happens internally when a user types a URL in the browser?
followUps:
  - q: The HTML parser stops at a script tag. Does the browser just sit and wait?
    a: >-
      No. While the parser is blocked, the preload scanner reads ahead in the raw HTML and starts downloading the
      images, stylesheets and scripts it finds. That is why resources added by JavaScript, or a hero image set only in
      CSS, are discovered late and load slowly.
  - q: Which steps can you shorten for a first-time visitor?
    a: >-
      Use `<link rel="preconnect">` for critical third-party origins so DNS, TCP and TLS happen early, serve from a CDN
      close to the user, and enable HTTP/2 or HTTP/3 so many requests share one connection. HTTP/3 runs over QUIC, which
      combines the transport and TLS handshakes into a single round trip.
  - q: When the user presses Back, does the browser repeat all of this?
    a: >-
      Not if the page is restored from the back/forward cache, which keeps a full in-memory snapshot of the page,
      JavaScript state included, and shows it instantly. Pages are excluded if they use an `unload` handler, or
      `Cache-Control: no-store` in some browsers, so use `pagehide` instead of `unload` and listen for `pageshow` with
      `persisted` to refresh stale data.
difficulty: medium
tags: [browser, networking, senior]
order: 1
answer: >-
  When a URL is entered, the browser resolves DNS, establishes a secure connection, requests the page, downloads
  resources, builds DOM and CSSOM, performs layout and paint, executes JavaScript, and finally makes the page
  interactive.
note: >-
  Order nuance: a classic `<script>` without `defer`/`async` runs during parsing and blocks it, so it runs before first paint. `defer` and module scripts run after parsing; the page becomes interactive once scripts (and any hydration) finish.
---

### Steps

1. Browser checks cache
2. DNS resolves domain to IP
3. TCP connection is created
4. TLS handshake happens for HTTPS
5. Browser sends HTTP request
6. Server responds with HTML
7. Browser parses HTML
8. CSS, JS, images are downloaded
9. DOM and CSSOM are built
10. Render tree is created
11. Layout, paint, and compositing happen
12. JavaScript runs and page becomes interactive
