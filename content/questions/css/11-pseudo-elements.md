---
id: css-pseudo-elements
title: How would you add a required-field asterisk without touching the HTML, and which other pseudo-elements do you use?
alsoAsked: What are pseudo-elements?
followUps:
  - q: Why does my `::before` not show up?
    a: >-
      It needs a `content` property, even `content: ""`, or the box is not generated. It also does not work on
      replaced or void elements such as `<img>` and `<input>`, because they have no content box to hold it, so wrap
      them or use a sibling element.
  - q: Is text added with `content` read by screen readers?
    a: >-
      Usually yes, so the required asterisk may be announced as "star" and a decorative icon character may be read
      aloud. You can give generated content alternative text, for example `content: "★" / ""` to mark it decorative.
      Never put essential information only in CSS content, because it cannot be selected or copied either.
  - q: Why should pseudo-elements use `::` rather than `:`?
    a: >-
      The double colon was introduced in CSS3 to tell pseudo-elements apart from pseudo-classes. Browsers still accept
      single-colon `:before`, `:after`, `:first-line` and `:first-letter` for backward compatibility, but newer ones
      such as `::placeholder` and `::marker` only work with two colons.
difficulty: easy
tags: [styling]
order: 11
answer: >-
  Pseudo-elements style specific parts of an element or insert virtual content. Examples are `::before`, `::after`,
  `::first-letter`, `::first-line`, and `::placeholder`.
---

### Definition

Pseudo-elements style a specific part of an element.

They usually use double colon:

- `::before`
- `::after`
- `::first-letter`
- `::first-line`
- `::placeholder`

### Example

```css
.badge::before {
  content: "★ ";
}

p::first-letter {
  font-size: 32px;
  font-weight: bold;
}
```

### Real-life scenario

Adding an icon before text without adding extra HTML.

```css
.required::after {
  content: " *";
  color: red;
}
```

```html
<label class="required">Email</label>
```
