---
id: browser-rendering-pipeline
title: The HTML has arrived but the screen is still blank. Walk me through how the browser turns it into pixels.
alsoAsked: How does browser rendering work internally?
followUps:
  - q: Why is CSS render-blocking when images are not?
    a: >-
      Without the CSSOM the browser cannot know how anything should look, so painting early would show unstyled content
      and then jump. An image only fills its own box, so the page can render around it while it loads. That is why
      critical CSS should be small and early, and non-critical CSS deferred.
  - q: How do `async` and `defer` scripts differ?
    a: >-
      Both download without blocking the HTML parser. `defer` scripts run in document order after parsing finishes, just
      before `DOMContentLoaded`, while `async` scripts run as soon as they arrive, in any order, pausing the parser at
      that point. Use `defer` for app code that needs the DOM and `async` for independent scripts like analytics.
  - q: "Does `display: none` or `visibility: hidden` remove an element from the render tree?"
    a: >-
      Only `display: none`. That element and its children are left out of the render tree and take no space, so toggling
      it triggers layout. With `visibility: hidden` the element stays in the render tree and keeps its space, it just is
      not painted.
difficulty: hard
tags: [browser, rendering, performance, senior]
order: 2
answer: >-
  The browser parses HTML and CSS, creates DOM and CSSOM, builds the render tree, calculates layout, paints pixels, and
  composites layers. Performance problems usually come from blocking resources, layout recalculation, heavy
  JavaScript, and large paints.
---

### Steps

1. Parse HTML → DOM
2. Parse CSS → CSSOM
3. Combine DOM + CSSOM → Render Tree
4. Layout/Reflow → calculate positions
5. Paint → draw pixels
6. Composite → combine layers on screen
