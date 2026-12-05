---
id: css-units
title: You are setting font sizes, spacing and a full-height hero. Where would you use `px`, `em`, `rem`, `%`, `vh` and `vw`?
alsoAsked: Difference between em, rem, %, px, vh, and vw
followUps:
  - q: Why do people say font sizes should be in `rem` rather than `px`?
    a: >-
      `rem` scales with the root font size, which follows the user's default font-size setting in the browser, so
      someone who sets 20px as their default gets larger text everywhere. Text sized in `px` ignores that setting,
      although page zoom still works. Media queries written in `em` or `rem` also follow the browser default, not your
      `html` font size.
  - q: "Why does `height: 100vh` cut off content on mobile browsers?"
    a: >-
      On mobile, `vh` is based on the largest viewport, measured with the address bar hidden, so while the toolbar is
      visible the element is taller than the visible area. Use `100dvh`, which updates as the toolbar shows and hides,
      `100svh` for a stable size that always fits, or `min-height` instead of `height`.
  - q: "Why can `width: 100vw` cause a horizontal scrollbar?"
    a: >-
      `vw` includes the width of a classic vertical scrollbar, so a `100vw` element is wider than the space next to
      the scrollbar on desktop. Use `width: 100%` for full-width blocks, and reach for `vw` only when you deliberately
      break out of a centered container.
difficulty: medium
tags: [styling, responsive]
order: 7
answer: >-
  `px` is fixed. `em` depends on parent font size (for other properties, the element's own font size). `rem` depends
  on root font size. `%` depends on parent size. `vh` depends on viewport height. `vw` depends on viewport width.
note: >-
  The doc said `em` is relative to the parent's font size. That holds for `font-size` only; for other
  properties such as `padding` or `width`, `em` uses the element's own font size.
  Percentage `padding` and `margin`, even vertical ones, resolve against the containing block's width. On mobile, `100vh` ignores the browser toolbar; prefer `100dvh` (or `svh`/`lvh`) for full-height layouts.
---

### `px`

Fixed unit.

```css
.box {
  width: 200px;
}
```

Good for borders, icons, small fixed sizes.

### `em`

Relative to the parent element’s font size when used for `font-size`. For other properties, such as `padding`, it is relative to the element’s own font size.

```css
.parent {
  font-size: 20px;
}

.child {
  font-size: 2em; /* 40px */
}
```

### `rem`

Relative to root HTML font size.

```css
html {
  font-size: 16px;
}

.title {
  font-size: 2rem; /* 32px */
}
```

### `%`

Relative to parent size.

```css
.box {
  width: 50%;
}
```

### `vh`

Relative to viewport height.

```css
.hero {
  height: 100vh;
}
```

### `vw`

Relative to viewport width.

```css
.full-width {
  width: 100vw;
}
```

### Real-life scenario

- `px` → border, icon size
- `rem` → font size
- `%` → responsive width
- `vh` → full screen hero section
- `vw` → full viewport width
