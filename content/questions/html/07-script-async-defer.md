---
id: html-script-async-defer
title: Your main bundle is blocking first paint. Would you load it with a plain `<script>`, `async` or `defer`, and why?
alsoAsked: Difference between script, async, and defer
followUps:
  - q: Does `type="module"` behave like `async` or like `defer`?
    a: >-
      Module scripts are deferred by default: they download in parallel and run in order after parsing, so adding
      `defer` changes nothing. Adding `async` makes a module run as soon as it and its imports are ready. Inline
      module scripts are deferred too, whereas inline classic scripts ignore both attributes.
  - q: When do `defer` scripts run relative to `DOMContentLoaded`?
    a: >-
      After the document has been parsed but before `DOMContentLoaded` fires, and the event waits for them. `async`
      scripts are not tied to it, so they can run before or after it, which is why an `async` script should not depend
      on the DOM being complete or on another script.
  - q: Why do older codebases put scripts at the end of `<body>`, and is `defer` in the `<head>` better?
    a: >-
      At the end of `<body>`, the content above has already been parsed, so the script does not block it and can query
      the DOM. A `defer` script in the `<head>` gives the same guarantees but is discovered earlier, so its download
      starts sooner and overlaps with HTML parsing.
difficulty: medium
tags: [performance, browser]
order: 7
answer: >-
  A normal script blocks HTML parsing. `async` downloads in parallel and executes immediately when ready, so order is
  not guaranteed. `defer` downloads in parallel but executes after HTML parsing, preserving order.
---

### Normal script

```html
<script src="app.js"></script>
```

The browser stops parsing HTML, downloads the script, executes it, then continues parsing.

This can block page loading.

### `async`

```html
<script src="analytics.js" async></script>
```

The script downloads in parallel and executes as soon as it is ready.

Order is not guaranteed.

**Real-life scenario:** use `async` for independent scripts like analytics or ads.

### `defer`

```html
<script src="app.js" defer></script>
```

The script downloads in parallel but executes only after HTML parsing is complete.

Order is preserved.

**Real-life scenario:** use `defer` for your main JavaScript file that depends on the DOM.
