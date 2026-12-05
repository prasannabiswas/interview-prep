---
id: css-sticky-header
title: "Your `position: sticky` header scrolls away with the page. What would you check?"
alsoAsked: How do you create a sticky header?
followUps:
  - q: Which `overflow` values on an ancestor break sticky, and how do you find the culprit?
    a: >-
      An ancestor with `overflow: hidden`, `auto` or `scroll` becomes the scroll container that sticky attaches to, so
      if that ancestor does not itself scroll, the header never sticks. `overflow: clip` clips without creating a
      scroll container, so it is a safe replacement for `hidden`. In DevTools, walk up the parent elements and check
      each one's computed `overflow`.
  - q: The sticky header covers headings when you jump to an in-page link. How do you fix that?
    a: >-
      Set `scroll-padding-top` on the scroll container (usually `html`) to the header's height, or `scroll-margin-top`
      on the targets. It also helps with WCAG 2.2 Focus Not Obscured, which says a sticky header must not completely
      hide the focused element.
  - q: Why does a sticky header or sidebar stop sticking partway down the page?
    a: >-
      A sticky element cannot leave its parent, so if it sits inside a wrapper that ends early, it scrolls away with
      that wrapper. Make it a child of the long scrolling container instead. In a flex or grid row, a sticky sidebar
      stretched to the row's full height has no room to move, and `align-self: start` fixes it.
difficulty: medium
tags: [layout]
order: 17
answer: >-
  I create a sticky header using `position: sticky`, `top: 0`, a background color, and proper `z-index` so it
  remains visible while scrolling.
---

### Definition

A sticky header stays at the top when the user scrolls.

### Example

```css
.header {
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: white;
}
```

```html
<header class="header">
  <nav>Navbar</nav>
</header>
```

### Real-life scenario

Most dashboards and ecommerce websites keep navigation visible while scrolling.

### Important notes

For sticky to work:

- `top` must be defined
- parent should not have problematic `overflow`
- `z-index` may be needed
- background should be set
