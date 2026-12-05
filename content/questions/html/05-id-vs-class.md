---
id: html-id-vs-class
title: When would you use an `id` instead of a `class`, and why do many teams avoid styling with ids?
alsoAsked: Difference between id and class
followUps:
  - q: What actually happens if two elements share the same `id`?
    a: >-
      The page still renders, but the HTML is invalid. `getElementById` returns only the first match, `<label for>`
      and `aria-labelledby` can point at the wrong element, and fragment links jump to the first one. It often happens
      when a component with a hard-coded id renders twice; in React, generate ids with `useId()`.
  - q: Why is the high specificity of an `id` a problem in a large codebase?
    a: >-
      One id outweighs any number of classes, so overriding a `#header .link` rule later needs another id or
      `!important`, and specificity keeps escalating. Keeping selectors to a single class, or wrapping legacy rules in
      `:where()` (which has zero specificity), keeps overrides predictable.
  - q: Besides styling, what is an `id` actually needed for?
    a: >-
      It is the hook for fragment links (`href="#pricing"`), `<label for>`, ARIA relationships such as `aria-controls`
      and `aria-describedby`, and `popovertarget` on buttons. Browsers also expose elements with an id as global
      variables on `window`, which is a source of confusing bugs rather than something to rely on.
difficulty: easy
tags: [dom, styling]
order: 5
answer: >-
  `id` uniquely identifies one element, while `class` can be shared by multiple elements. `id` has higher CSS
  specificity than `class`, but for styling, classes are generally preferred.
---

### `id`

An `id` is unique on a page.

```html
<h1 id="main-title">Welcome</h1>
```

Use `id` when one specific element needs to be targeted.

### `class`

A `class` can be reused on multiple elements.

```html
<p class="text-red">Error message</p>
<span class="text-red">Required field</span>
```

Use `class` for styling multiple elements.

### Real-life scenario

In a school, a roll number is like an `id`: unique for one student.

A class name like “Grade 10” is like a `class`: many students can belong to it.
