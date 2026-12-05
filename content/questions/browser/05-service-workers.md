---
id: browser-service-workers
title: Your users often lose network on the move. What would a service worker add beyond normal browser caching?
alsoAsked: How do service workers improve frontend applications?
followUps:
  - q: You deployed a new version, but users still see the old app. Why?
    a: >-
      A new service worker installs but waits until every tab controlled by the old worker is closed, and a cache-first
      old worker keeps serving old files meanwhile. Show an "update available" prompt that tells the waiting worker to
      call `skipWaiting()` and then reloads, or call `skipWaiting()` and `clients.claim()` automatically if mixing old
      and new assets is safe. The browser only installs a new worker when `sw.js` or a script it imports changes byte
      for byte.
  - q: Which caching strategy would you use for different requests?
    a: >-
      Cache-first for hashed static assets, since their content never changes. Network-first with a cache fallback for
      HTML and API data that should be fresh but still work offline. Stale-while-revalidate for things like avatars or
      config where slightly old data is fine. Workbox provides these strategies so you don't write them by hand.
  - q: When can a service worker make things worse?
    a: >-
      A buggy worker can keep serving a broken or outdated app to every user until it is replaced, and starting the
      worker adds latency to navigations when it is not already running. Cached API responses can show stale data, or a
      previous user's data after logout, if caches are not cleared. Keep a kill switch ready, such as a no-op worker
      that unregisters itself.
difficulty: medium
tags: [browser, caching, senior]
order: 5
answer: >-
  Service workers improve frontend apps by caching static assets and API responses, enabling offline support, reducing
  network dependency, supporting push notifications, and improving repeat load performance.
---

### Meaning

A service worker is a background script that can intercept network requests, cache files, and support offline behavior.

### Benefits

- Offline support
- Asset caching
- Background sync
- Push notifications
- Faster repeat visits
- Progressive Web App support
