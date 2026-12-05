---
id: css-responsive-layout
title: You are handed a desktop-only layout. Which techniques would you use to make it work down to mobile?
alsoAsked: How do you make a responsive layout?
followUps:
  - q: How would you make font sizes scale smoothly between mobile and desktop?
    a: >-
      Use `clamp()`, for example `font-size: clamp(1rem, 0.8rem + 1vw, 1.5rem)`, which grows with the viewport but
      never goes below or above the limits. Keep a `rem` part in the middle value so the text still responds to the
      user's font-size setting and to browser zoom.
  - q: How do you serve smaller images to phones instead of just shrinking them with CSS?
    a: >-
      Use `srcset` with width descriptors and a `sizes` attribute so the browser picks the right file for the slot and
      screen density, or `<picture>` with `<source media>` when you need a different crop. `max-width: 100%` only
      scales the display; the phone still downloads the full-size file.
  - q: Your media queries work in DevTools but not on a real phone. What is the first thing to check?
    a: >-
      The viewport meta tag. Without `<meta name="viewport" content="width=device-width, initial-scale=1">`, mobile
      browsers lay the page out at a desktop-like width (around 980px) and zoom out, so your small-screen media
      queries never match.
difficulty: medium
tags: [responsive, layout]
order: 9
answer: >-
  I make layouts responsive using flexible units, Flexbox, Grid, media queries, responsive images, and mobile-first
  design.
---

### Definition

A responsive layout adjusts automatically across desktop, tablet, and mobile screens.

### Practical techniques

#### 1. Use flexible units

```css
.container {
  width: 90%;
  max-width: 1200px;
}
```

#### 2. Use Flexbox

```css
.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
```

#### 3. Use CSS Grid

```css
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
}
```

#### 4. Use media queries

```css
@media (max-width: 600px) {
  .sidebar {
    display: none;
  }
}
```

#### 5. Use responsive images

```css
img {
  max-width: 100%;
  height: auto;
}
```

### Real-life scenario

An ecommerce page should show multiple products in a row on desktop, but one product per row on mobile.
