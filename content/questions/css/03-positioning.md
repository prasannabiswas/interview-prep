---
id: css-positioning
title: Which `position` value would you use for a badge on an icon, a floating chat button and a sticky navbar, and why?
alsoAsked: Difference between relative, absolute, fixed, and sticky
followUps:
  - q: An `absolute` badge is positioned against the whole page instead of its icon. What is wrong?
    a: >-
      The icon wrapper is not positioned, so the browser looks further up for the nearest ancestor whose `position` is
      not `static`, falling back to the initial containing block. Add `position: relative` to the wrapper. An ancestor
      with a `transform` or `filter` also becomes the containing block for absolute children, which can surprise you
      the other way.
  - q: "Why does a `position: fixed` modal sometimes scroll with the page instead of staying on screen?"
    a: >-
      If any ancestor has a `transform`, `filter`, `perspective` or `will-change: transform`, that ancestor becomes
      the containing block, so the modal is fixed to it rather than to the viewport. Animation wrappers are a common
      culprit. Rendering the modal at the end of `<body>` through a portal, or using `<dialog>` with `showModal()` so
      it sits in the top layer, avoids the problem.
  - q: "Does `position: relative` with `top: 10px` push the next elements down?"
    a: >-
      No. The element is drawn 10px lower, but its original space in the flow is kept, so siblings stay put and it may
      overlap them. Use `margin` when you want the surrounding content to move.
difficulty: medium
tags: [layout]
order: 3
answer: >-
  `relative` moves an element from its normal position. `absolute` positions it relative to the nearest positioned
  ancestor. `fixed` keeps it fixed to the viewport. `sticky` behaves like relative until it reaches a scroll
  threshold, then sticks like fixed, but only while its parent container is still in view.
note: >-
  The doc said a sticky element "becomes fixed". It only sticks within its parent (containing block) and scrolls away
  with it, which is why sticky inside a short wrapper seems not to work.
---

### `relative`

Element stays in normal flow but can be moved relative to its original position.

```css
.box {
  position: relative;
  top: 10px;
  left: 20px;
}
```

### `absolute`

Element is removed from normal flow and positioned relative to the nearest positioned parent.

```css
.parent {
  position: relative;
}

.child {
  position: absolute;
  top: 0;
  right: 0;
}
```

### `fixed`

Element is positioned relative to the browser viewport. It stays fixed even when scrolling.

```css
.chat-button {
  position: fixed;
  bottom: 20px;
  right: 20px;
}
```

### `sticky`

Element behaves normally until a scroll position is reached, then it sticks. It stops sticking when its parent scrolls out of view.

```css
.header {
  position: sticky;
  top: 0;
}
```

### Real-life scenario

- `relative` → move badge slightly
- `absolute` → notification count inside icon
- `fixed` → floating WhatsApp button
- `sticky` → navbar sticks at top while scrolling
