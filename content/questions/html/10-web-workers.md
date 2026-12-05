---
id: html-web-workers
title: A large file import freezes the UI for several seconds. How would a Web Worker help?
alsoAsked: What are Web Workers?
followUps:
  - q: Can a Web Worker update the DOM directly?
    a: >-
      No. Workers have no access to `document`, `window` or the DOM; their global scope (`self`) offers things like
      `fetch`, timers, IndexedDB and `WebSocket`. They send results back with `postMessage`, and the main thread
      updates the UI. `OffscreenCanvas` is the exception that lets a worker draw to a canvas.
  - q: What does `postMessage` cost when you send a large array to a worker?
    a: >-
      Data is copied with the structured clone algorithm, so a big object is duplicated and the cloning itself takes
      time on the sending thread. For binary data, list an `ArrayBuffer` as transferable to move ownership instead of
      copying; the sender's buffer is then detached and unusable. `SharedArrayBuffer` allows true sharing but requires
      cross-origin isolation headers.
  - q: How is a Web Worker different from a Service Worker?
    a: >-
      A Web Worker belongs to the page that created it and exists to offload computation. A Service Worker sits
      between your origin's pages and the network, intercepts `fetch` requests for caching and offline support,
      receives push messages, and is started and stopped by the browser independently of any tab. Neither can touch
      the DOM.
difficulty: hard
tags: [performance, browser]
order: 10
answer: >-
  Web Workers let us run JavaScript in the background, separate from the main UI thread. They are useful for heavy
  calculations, file processing, image processing, or large data operations without freezing the page.
---

### Definition

Web Workers allow JavaScript to run in a background thread without blocking the main UI thread.

### Real-life scenario

If a page needs to process a huge file or perform heavy calculation, doing it on the main thread can freeze the UI. A Web Worker runs that task separately.

### Example

```js title="worker.js"
self.onmessage = function (event) {
  const number = event.data;

  let result = 0;

  for (let i = 0; i < number; i++) {
    result += i;
  }

  self.postMessage(result);
};
```

```html title="Main file"
<script>
  const worker = new Worker("worker.js");

  worker.postMessage(100000000);

  worker.onmessage = function (event) {
    console.log("Result:", event.data);
  };
</script>
```
