---
id: html-semantic-tags
title: A page looks identical whether it is built from `<div>`s or semantic tags. Why does the choice still matter?
alsoAsked: What are semantic HTML tags?
followUps:
  - q: What does a screen reader actually get from `<nav>`, `<main>` and `<header>`?
    a: >-
      They map to landmark roles (`navigation`, `main` and `banner`), so screen reader users can jump between page
      regions with a single shortcut instead of reading everything in order. `<header>` and `<footer>` only become the
      page-level `banner` and `contentinfo` landmarks when they are not nested inside `<article>`, `<aside>`,
      `<main>`, `<nav>` or `<section>`.
  - q: Is a `<div class="heading">` styled to look like a heading as good as an `<h2>`?
    a: >-
      No. Screen reader users skim a page by jumping from heading to heading, and a styled `<div>` is not in that
      list. `role="heading"` with `aria-level="2"` can patch it, but a real `<h1>`–`<h6>` is simpler and also gives
      crawlers a clear content hierarchy.
  - q: When is a plain `<div>` still the right choice?
    a: >-
      When the wrapper exists only for layout or styling, such as a flex row or a grid container, and has no meaning
      of its own. Wrapping everything in `<section>` or `<article>` just to avoid `<div>` adds noise for assistive
      technology rather than meaning.
difficulty: easy
tags: [seo, accessibility]
order: 1
answer: >-
  Semantic HTML tags describe the purpose of content. They improve readability, SEO, accessibility, and
  maintainability. Examples are `header`, `nav`, `main`, `section`, `article`, `aside`, and `footer`.
---

### Definition

Semantic HTML tags clearly describe the meaning of the content inside them.

Instead of using only generic tags like:

```html
<div></div>
```

we use meaningful tags like:

```html
<header></header>
<nav></nav>
<main></main>
<section></section>
<article></article>
<footer></footer>
```

### Real-life scenario

Think of a newspaper. It has a headline, article body, author section, sidebar, and footer. Semantic HTML gives the same structure to a webpage.

### Example

```html
<header>
  <h1>My Blog</h1>
</header>

<nav>
  <a href="/home">Home</a>
  <a href="/about">About</a>
</nav>

<main>
  <article>
    <h2>HTML Interview Questions</h2>
    <p>This article explains common HTML questions.</p>
  </article>
</main>

<footer>
  <p>Copyright 2026</p>
</footer>
```
