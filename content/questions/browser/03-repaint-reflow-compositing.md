---
id: browser-repaint-reflow-compositing
title: Your slide-in menu animates `left` and stutters on mobile. Explain reflow, repaint and compositing, and how you'd fix it.
alsoAsked: Repaint vs reflow vs compositing
followUps:
  - q: What is layout thrashing?
    a: >-
      It is forcing the browser to recalculate layout again and again in one frame, usually by writing a style and then
      reading a geometry property such as `offsetWidth` or `getBoundingClientRect()` inside a loop. Each read forces a
      synchronous reflow to return an up-to-date value. Batch all reads first, then all writes, or move the writes into
      `requestAnimationFrame`.
  - q: "Should you put `will-change: transform` on everything that animates?"
    a: >-
      No. `will-change` promotes the element to its own compositor layer ahead of time, and every layer costs GPU
      memory, so overusing it can make low-end phones slower, not faster. Apply it to the few elements that animate
      often, or just before an animation starts, and remove it afterwards.
  - q: How do you check in DevTools whether an animation is compositor-only?
    a: >-
      Turn on Paint flashing in the Rendering drawer, which highlights repainted areas in green, and Layer borders to
      see compositor layers. In a Performance recording, repeated purple Layout or green Paint work on every frame means
      the animation is not compositor-only. Animating only `transform` and `opacity` should avoid both.
difficulty: medium
tags: [browser, rendering, performance, senior]
order: 3
answer: >-
  Reflow recalculates layout and is expensive. Repaint redraws visual styles. Compositing is usually cheaper because
  the browser can move layers using GPU. For animations, prefer `transform` and `opacity`.
---

### Reflow

Browser recalculates layout.

Triggered by:

- `width`
- `height`
- `margin`
- `padding`
- `font-size`
- DOM changes

### Repaint

Browser redraws pixels without changing layout.

Triggered by:

- `color`
- `background-color`
- `visibility`
- `box-shadow`

### Compositing

Browser moves already-painted layers.

Efficient properties:

- `transform`
- `opacity`
