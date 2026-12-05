---
id: css-center-a-div
title: Show me a few ways to center an element horizontally and vertically. Which one do you reach for first?
alsoAsked: How do you center a div?
followUps:
  - q: "When is the `position: absolute` plus `translate(-50%, -50%)` method still useful?"
    a: >-
      When the element must sit on top of other content without affecting layout, such as a loader over a card. The
      transform shifts it by half its own size, so it works without knowing its dimensions, but it can blur text at
      fractional pixel positions. For an absolutely positioned element with a fixed width and height, `inset: 0` with
      `margin: auto` centers it without the transform.
  - q: How do you center something horizontally in normal flow?
    a: >-
      For a block with a set width, use `margin-inline: auto`. For inline content or text inside a block, use
      `text-align: center` on the parent. Neither centers vertically, which is where Flexbox or Grid come in.
  - q: "Why does `align-items: center` do nothing on my full-page container?"
    a: >-
      The container is only as tall as its content, so there is no extra space to center in. Give it a height,
      typically `min-height: 100dvh` rather than `100vh` on mobile, so the element is centered within the visible
      viewport.
difficulty: easy
tags: [layout]
order: 16
answer: >-
  The easiest modern way to center a div both horizontally and vertically is using Flexbox with
  `justify-content: center` and `align-items: center`, or Grid with `place-items: center`.
note: >-
  `height: 100vh` overflows on mobile when the browser toolbar is visible; `100dvh` tracks the real visible height.
---

### Best modern way: Flexbox

```css
.parent {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
}
```

```html
<div class="parent">
  <div class="child">Centered</div>
</div>
```

### Grid method

```css
.parent {
  height: 100vh;
  display: grid;
  place-items: center;
}
```

### Absolute method

```css
.parent {
  position: relative;
  height: 100vh;
}

.child {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
```

### Real-life scenario

Centering login cards, modals, loaders, and empty-state messages.
