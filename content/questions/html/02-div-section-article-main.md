---
id: html-div-section-article-main
title: You are marking up a blog listing page. Where do `<main>`, `<section>`, `<article>` and `<div>` each belong?
alsoAsked: Difference between div, section, article, and main
followUps:
  - q: Does a `<section>` show up as a landmark for screen reader users?
    a: >-
      Only when it has an accessible name, usually via `aria-labelledby` pointing at its heading; then it is exposed
      as a `region` landmark. An unnamed `<section>` is treated like a generic container, so it groups content for you
      but does not help navigation.
  - q: Can a page have more than one `<main>`?
    a: >-
      Only one `<main>` may be visible at a time. Others are allowed in the markup if all but one carry the `hidden`
      attribute, which some SPAs use when switching views. `<main>` also must not be nested inside `<article>`,
      `<aside>`, `<header>`, `<footer>` or `<nav>`.
  - q: Should every product card in a grid be an `<article>`?
    a: >-
      Only if each card makes sense on its own; the test is whether it could be reused or syndicated outside the page,
      like a blog post or a comment. For simple repeated items, a `<ul>` with `<li>` cards is often better, because
      screen readers announce the list and how many items it has.
difficulty: easy
tags: [accessibility, seo]
order: 2
answer: >-
  `div` is non-semantic and used for layout. `section` groups related content. `article` represents independent
  reusable content. `main` contains the primary page content.
---

### `div`

`div` is a generic container. It has no semantic meaning.

```html
<div class="card">
  <h2>Product Name</h2>
  <p>Product description</p>
</div>
```

Use `div` mainly for styling or layout.

### `section`

`section` is used for a meaningful group of related content.

```html
<section>
  <h2>Features</h2>
  <p>Our app provides fast performance and security.</p>
</section>
```

Use it when the block has a heading and represents a page section.

### `article`

`article` is used for independent content that can stand alone.

```html
<article>
  <h2>How to Learn HTML</h2>
  <p>This blog post explains HTML basics.</p>
</article>
```

Examples: blog post, news article, comment, forum post.

### `main`

`main` represents the main content of the page. There should usually be only one `main` tag per page.

```html
<main>
  <h1>Dashboard</h1>
  <p>Welcome to your dashboard.</p>
</main>
```
