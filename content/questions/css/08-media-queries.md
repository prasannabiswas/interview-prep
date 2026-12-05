---
id: css-media-queries
title: What conditions can a media query respond to, and how would you collapse a three-column grid on mobile?
alsoAsked: How do media queries work?
followUps:
  - q: When would a container query be a better choice than a media query?
    a: >-
      When a component's layout should depend on the space it is given rather than the screen size. The same card in a
      narrow sidebar and a wide main column can switch layouts with `container-type: inline-size` on the wrapper and
      `@container (min-width: 400px)` rules, which a media query cannot express.
  - q: Mobile-first or desktop-first breakpoints, which do you prefer and why?
    a: >-
      Mobile-first means base styles target small screens and `min-width` queries add layout as space grows. It
      usually needs less overriding CSS, because small layouts are simpler and you add rather than undo. The newer
      range syntax, such as `(width >= 768px)`, also avoids off-by-one gaps between `max-width: 767px` and `min-width:
      768px`.
  - q: What else can media queries detect besides screen width?
    a: >-
      User preferences such as `prefers-reduced-motion` and `prefers-color-scheme`, input capabilities such as
      `(hover: hover)` and `(pointer: coarse)`, and `print` for print styles. Respecting `prefers-reduced-motion`
      matters for accessibility, so wrap large animations in a query that honors it.
difficulty: easy
tags: [responsive]
order: 8
answer: >-
  Media queries allow us to write responsive CSS by applying different styles based on screen width, height,
  orientation, or device features.
---

### Definition

Media queries apply CSS based on screen size, device type, orientation, or other conditions.

### Example

```css
.container {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

@media (max-width: 768px) {
  .container {
    grid-template-columns: 1fr;
  }
}
```

On desktop, it shows 3 columns. On mobile, it shows 1 column.

### Real-life scenario

A product grid may show:

- Desktop → 4 columns
- Tablet → 2 columns
- Mobile → 1 column
