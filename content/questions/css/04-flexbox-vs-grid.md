---
id: css-flexbox-vs-grid
title: Your navbar uses Flexbox and your product listing uses Grid. How do you decide which one fits a layout?
alsoAsked: Flexbox vs Grid
followUps:
  - q: Can you use Flexbox and Grid together on the same page?
    a: >-
      Yes, and most real layouts do. A typical split is Grid for the page shell or the product listing and Flexbox
      inside each card or header to align its contents. `subgrid` lets nested cards line up their titles and buttons
      with the parent grid's tracks.
  - q: A long word or URL makes a flex item overflow its container. Why, and how do you fix it?
    a: >-
      Flex items default to `min-width: auto`, so they will not shrink below their content's minimum size. Setting
      `min-width: 0` (or an `overflow` other than `visible`) on the item lets it shrink, and then `overflow-wrap:
      anywhere` or `text-overflow: ellipsis` handles the text. Grid has the same issue with `1fr` tracks, fixed with
      `minmax(0, 1fr)`.
  - q: How do you build a card grid that adapts to its width without media queries?
    a: >-
      `grid-template-columns: repeat(auto-fit, minmax(250px, 1fr))` fits as many columns of at least 250px as the
      container allows and stretches them to fill the row. With `auto-fill`, empty tracks are kept when there are few
      items, so the cards do not stretch across the whole row. Use `minmax(min(250px, 100%), 1fr)` so a container
      narrower than 250px does not overflow.
difficulty: medium
tags: [layout]
order: 4
answer: >-
  Flexbox is best for one-dimensional alignment, either row or column. Grid is best for two-dimensional layouts where
  we need rows and columns together.
---

### Definition

Flexbox is mainly for **one-dimensional layouts**.

Grid is mainly for **two-dimensional layouts**.

```text
Flexbox → row OR column
Grid    → row AND column
```

### Flexbox example

```css
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
```

Best for:

- Navbar
- Button group
- Card actions
- Horizontal alignment

### Grid example

```css
.product-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
```

Best for:

- Dashboard layout
- Image gallery
- Product listing
- Page structure

### Real-life scenario

Use Flexbox for arranging items in a navbar.

Use Grid for arranging products in rows and columns.
