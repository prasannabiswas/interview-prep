---
id: css-bem
title: What problem does BEM solve, and how would you name the parts of a pricing card with it?
alsoAsked: What is BEM?
followUps:
  - q: Would you still use BEM with CSS Modules or Tailwind?
    a: >-
      Usually not. CSS Modules already scope class names per file, so short names like `.title` are safe, and Tailwind
      avoids custom class names altogether. BEM earns its keep in global stylesheets, server-rendered templates or
      design systems shipped as plain CSS, where nothing else prevents collisions.
  - q: How do you name an element nested inside another element, like a title inside a card's header?
    a: >-
      Do not chain elements as in `card__header__title`. BEM names are flat relative to the block, so it is just
      `card__title`, even if the DOM nests it deeper. If a piece is reusable on its own, make it a new block instead.
  - q: Why does BEM keep every selector to a single class?
    a: >-
      Every rule then has the same low specificity, so overrides depend on source order rather than selector weight,
      and you avoid descendant selectors like `.card .title` that break when markup moves. Modifiers are applied next
      to the base class (`card card--featured`), so they only declare what changes.
difficulty: easy
tags: [styling, architecture]
order: 13
answer: >-
  BEM is a CSS naming methodology. It separates classes into block, element, and modifier. It improves readability,
  avoids conflicts, and makes CSS easier to maintain.
---

### Definition

BEM stands for **Block Element Modifier**.

It is a CSS naming convention that makes class names readable and maintainable.

### Structure

```text
.block
.block__element
.block--modifier
```

### Example

```html
<div class="card card--featured">
  <h2 class="card__title">Premium Plan</h2>
  <button class="card__button">Buy Now</button>
</div>
```

```css
.card {
  padding: 20px;
}

.card__title {
  font-size: 24px;
}

.card__button {
  background-color: blue;
}

.card--featured {
  border: 2px solid gold;
}
```

### Real-life scenario

In a large project, random class names become hard to manage. BEM keeps naming predictable.
