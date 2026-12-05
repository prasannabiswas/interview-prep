---
id: css-box-model
title: "A card set to `width: 300px` renders 344px wide. Walk me through the box model and how you would fix it."
alsoAsked: Explain the CSS box model
followUps:
  - q: Why do the vertical margins between two paragraphs sometimes not add up?
    a: >-
      Adjacent vertical margins of blocks in normal flow collapse into one, equal to the larger margin, so 20px and
      30px give 30px rather than 50px. A child's top margin can also collapse through a parent that has no border,
      padding or content above it. Margins do not collapse in flex or grid containers, and `display: flow-root` on the
      parent stops parent-child collapsing.
  - q: What is the usual way to apply `border-box` globally, and why that pattern?
    a: >-
      Set `box-sizing: border-box` on `html` and `box-sizing: inherit` on `*, *::before, *::after`. Including the
      pseudo-elements catches decorative boxes, and inheriting lets a third-party widget that expects `content-box`
      opt out by changing only its root.
  - q: Do `outline` and `box-shadow` change an element's size?
    a: >-
      No. Neither is part of the box model, so they paint around (or, for an inset shadow, inside) the box without
      moving anything. That is why focus rings usually use `outline`, and why adding a border on hover makes neighbors
      jump while a `box-shadow` does not.
difficulty: easy
tags: [layout, styling]
order: 1
answer: >-
  The CSS box model defines how element size is calculated using content, padding, border, and margin.
  `box-sizing: border-box` is commonly used because it makes layout calculation easier.
---

### Definition

The CSS box model describes how every HTML element is treated as a rectangular box.

Each box has four parts:

**Content → Padding → Border → Margin**

### Real-life scenario

Think of a product package:

- Product itself = content
- Foam around product = padding
- Box boundary = border
- Space between boxes = margin

### Example

```css
.card {
  width: 300px;
  padding: 20px;
  border: 2px solid black;
  margin: 16px;
}
```

By default:

```text
Actual width = width + padding + border
Actual width = 300 + 40 + 4 = 344px
```

### Better approach

```css
* {
  box-sizing: border-box;
}
```

Now width includes content, padding, and border.
