---
id: css-pseudo-classes
title: Which pseudo-classes do you use most, and how do they let you style state without extra classes or JavaScript?
alsoAsked: What are pseudo-classes?
followUps:
  - q: What is the difference between `:focus` and `:focus-visible`?
    a: >-
      `:focus` matches whenever an element has focus, including after a mouse click. `:focus-visible` matches only
      when the browser decides a focus indicator is useful, mainly during keyboard navigation (text inputs always show
      it). Style focus rings with `:focus-visible` so mouse users do not see them on buttons while keyboard users
      always do.
  - q: What does `:has()` let you do that was not possible before?
    a: >-
      It selects an element based on what it contains or what follows it, effectively a parent selector. For example
      `.field:has(input:invalid)` can style the whole field wrapper, and `form:has(:user-invalid)` can reveal an error
      banner, all without JavaScript. It works in all modern browsers, but very broad selectors such as
      `body:has(...)` can be costly on large, frequently changing pages.
  - q: Why does `.item:nth-child(2)` not always select the second `.item`?
    a: >-
      `:nth-child()` counts every element sibling, not only those with `.item`, so the selector means the second
      child, and only if it also has `.item`. `:nth-of-type()` counts by tag name, not class, so the real fix is the
      newer `:nth-child(2 of .item)` syntax.
difficulty: easy
tags: [styling]
order: 10
answer: >-
  Pseudo-classes style elements based on state, user interaction, or position. Examples include `:hover`, `:focus`,
  `:first-child`, `:nth-child`, `:checked`, and `:disabled`.
---

### Definition

Pseudo-classes select elements based on state or position.

They start with one colon:

- `:hover`
- `:focus`
- `:first-child`
- `:nth-child()`
- `:disabled`
- `:checked`

### Example

```css
button:hover {
  background-color: black;
  color: white;
}

input:focus {
  border-color: blue;
}
```

### Real-life scenario

When a user hovers over a button, its color changes. When an input is focused, its border becomes highlighted.

### More examples

```css
li:first-child {
  font-weight: bold;
}

li:nth-child(odd) {
  background-color: #f5f5f5;
}
```
