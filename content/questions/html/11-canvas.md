---
id: html-canvas
title: What kind of features would you build with `<canvas>`, and how does drawing on it actually work?
alsoAsked: What is the canvas element?
followUps:
  - q: When would you pick SVG over `<canvas>` for a chart?
    a: >-
      SVG shapes are DOM nodes, so they scale crisply, can be styled with CSS, receive events per shape and can carry
      accessible names. Canvas is a bitmap you redraw yourself, which copes better with thousands of moving points and
      per-pixel work like image editing or games. Many charting libraries use SVG for typical dashboards and canvas
      for very dense data.
  - q: How do you make a `<canvas>` chart accessible?
    a: >-
      Its pixels are invisible to screen readers, so provide the same information another way: put fallback content
      such as a data table between the `<canvas>` tags, add `role="img"` with an `aria-label` summary, or show a
      visible summary next to it. Interactive canvas controls also need real focusable elements behind them.
  - q: Why does a canvas drawing look blurry on a phone or Retina screen?
    a: >-
      The `width` and `height` attributes set the bitmap size, while CSS only stretches it. On a screen with a
      `devicePixelRatio` of 2 or 3, multiply the attributes by that ratio, keep the CSS size the same, and call
      `ctx.scale(dpr, dpr)` so you can keep drawing in CSS pixels.
difficulty: easy
tags: [dom]
order: 11
answer: >-
  The `canvas` element provides a drawing area in HTML. JavaScript is used to draw graphics, animations, charts,
  games, or image-based features on it.
---

### Definition

The `<canvas>` element is used to draw graphics using JavaScript.

It can draw:

- Shapes
- Charts
- Games
- Animations
- Image editing
- Signatures

### Real-life scenario

An online signature pad or drawing board can be built using canvas.

### Example

```html
<canvas id="myCanvas" width="300" height="150"></canvas>

<script>
  const canvas = document.getElementById("myCanvas");
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "red";
  ctx.fillRect(20, 20, 100, 50);
</script>
```

### TypeScript-style example

```ts
const canvas = document.getElementById("myCanvas") as HTMLCanvasElement;
const ctx = canvas.getContext("2d");

if (ctx) {
  ctx.fillStyle = "red";
  ctx.fillRect(20, 20, 100, 50);
}
```
