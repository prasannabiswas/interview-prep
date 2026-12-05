---
id: css-performance
title: Your CSS bundle is large and animations stutter on mid-range phones. How would you optimize it?
alsoAsked: How do you optimize CSS performance?
followUps:
  - q: Does `will-change` make animations faster?
    a: >-
      It hints that an element is about to change, so the browser can promote it to its own layer ahead of time and
      avoid a stutter when the animation starts. Each layer costs GPU memory, so applying it broadly (or to `*`) can
      make things slower; add it shortly before the animation and remove it afterwards, or keep it for elements that
      animate constantly. It also creates a stacking context, which can change z-index behavior.
  - q: How do you find and remove unused CSS safely?
    a: >-
      Chrome DevTools' Coverage panel shows how much of each stylesheet was used while you exercised the page, and
      tools such as PurgeCSS or Tailwind's content scanning drop selectors not found in your source files. Class names
      built dynamically, such as `btn-${variant}`, are invisible to those scanners, so keep a safelist or write out
      full class names.
  - q: "What is `content-visibility: auto` and when does it help?"
    a: >-
      It lets the browser skip layout and paint for off-screen sections until they approach the viewport, which can
      cut initial rendering time on long pages. Pair it with `contain-intrinsic-size` so skipped sections keep a
      placeholder height and the scrollbar does not jump.
difficulty: hard
tags: [performance, styling]
order: 19
answer: >-
  I optimize CSS by removing unused styles, minifying CSS, avoiding complex selectors, using efficient animations with
  `transform` and `opacity`, splitting CSS properly, and loading critical CSS early.
---

### Definition

CSS performance optimization means writing CSS that loads faster, renders faster, and is easier for the browser to process.

### Practical techniques

#### 1. Remove unused CSS

Large unused CSS slows down page loading.

#### 2. Minify CSS

Remove whitespace and comments in production.

#### 3. Avoid overly complex selectors

Bad:

```css
body div ul li a span {
  color: red;
}
```

Better:

```css
.nav-link {
  color: red;
}
```

#### 4. Use efficient animations

Prefer animating `transform` and `opacity`.

Avoid animating `width`, `height`, `top`, `left`, and `margin`.

Better animation:

```css
.card {
  transition: transform 0.3s ease;
}

.card:hover {
  transform: translateY(-4px);
}
```

#### 5. Use critical CSS

Load important above-the-fold CSS first.

#### 6. Avoid too many large CSS files

Split CSS logically.

#### 7. Use CSS variables carefully

Good for themes and reusable values.

```css
:root {
  --primary-color: #2563eb;
}
```

### Real-life scenario

A landing page should load visible content fast. Heavy unused CSS can delay rendering.
