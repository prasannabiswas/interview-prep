---
id: css-block-inline-inline-block
title: You set `width` and `height` on a `<span>` and nothing changes. Why, and how do `inline`, `block` and `inline-block` differ?
alsoAsked: Difference between inline, block, and inline-block
followUps:
  - q: Why is there a small gap between `inline-block` items even with zero margin?
    a: >-
      The whitespace between the tags in your HTML is rendered as a space character, just like between words. You can
      remove the whitespace from the markup or set `font-size: 0` on the parent, but the simpler fix is Flexbox or
      Grid with `gap`, where whitespace between items is ignored.
  - q: What do `inline-flex` and `flow-root` tell you about how `display` works?
    a: >-
      Modern CSS treats `display` as two parts: an outer type (how the box sits among its siblings, block or inline)
      and an inner type (how its children are laid out, such as flow, flex or grid). `inline-flex` is an inline box
      with flex children, and `flow-root` is a block box that starts a new formatting context, so it contains floats
      and stops child margins collapsing through it.
  - q: Why does an image inside a `<div>` leave a few pixels of space below it?
    a: >-
      `<img>` is inline by default, so it sits on the text baseline and the space below is reserved for letter
      descenders. Setting `display: block` on the image, or `vertical-align: middle`, removes the gap.
difficulty: easy
tags: [layout]
order: 2
answer: >-
  `block` elements take full width and start on a new line. `inline` elements stay in the same line and take only
  content width. `inline-block` behaves like inline but supports width, height, margin, and padding properly.
---

### `block`

A block element starts on a new line and takes full available width.

```css
div {
  display: block;
}
```

Examples:

```html
<div></div>
<p></p>
<section></section>
```

### `inline`

An inline element stays in the same line and takes only required width.

```css
span {
  display: inline;
}
```

Examples:

```html
<span></span>
<a></a>
<strong></strong>
```

Width and height do not work properly on inline elements.

### `inline-block`

`inline-block` stays in the same line but allows width and height.

```css
.button {
  display: inline-block;
  width: 120px;
  height: 40px;
}
```

### Real-life scenario

Navbar links are often `inline` or `inline-block` because they appear side by side.
