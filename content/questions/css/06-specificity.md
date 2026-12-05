---
id: css-specificity
title: Your `.btn-primary` color is not applying. Walk me through how specificity decides which rule wins.
alsoAsked: What is specificity?
followUps:
  - q: If two selectors have the same specificity, which one wins?
    a: >-
      The one that comes later in the cascade order, counting across stylesheets in the order they load. That is why
      the import order of CSS files in a bundler matters, and why a library's CSS loaded after yours can override your
      rules of equal specificity.
  - q: What specificity do `:is()`, `:not()` and `:where()` have?
    a: >-
      `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, so `:is(#nav, .link)`
      counts as an id even when it matches through the class. `:where()` always has zero specificity, which makes it
      useful for library defaults that users can override with a single class.
  - q: How do cascade layers (`@layer`) change the picture?
    a: >-
      Layers are compared before specificity: for normal declarations, a rule in a later-declared layer beats one in
      an earlier layer regardless of selector weight, and unlayered styles beat all layers. Teams put resets and
      third-party CSS in early layers so their own single-class rules win without specificity hacks. For `!important`
      declarations the layer order is reversed.
difficulty: medium
tags: [styling]
order: 6
answer: >-
  Specificity is the priority system CSS uses to decide which style applies. Inline styles have the highest priority,
  followed by IDs, classes, and then element selectors. A declaration marked `!important` overrides all of them.
note: >-
  The doc's order left out `!important`: an `!important` declaration beats even inline styles. Strictly it is the
  cascade's importance step rather than specificity, so use it sparingly.
  In the modern cascade, origin and `@layer` are compared before specificity, and inline styles are their own step above all selectors rather than a specificity level.
---

### Definition

Specificity decides which CSS rule wins when multiple rules target the same element.

### Specificity order

```text
Inline style > ID > Class / Attribute / Pseudo-class > Element
```

An `!important` declaration overrides all of these, including inline styles.

### Example

```css
p {
  color: blue;
}

.text {
  color: green;
}

#title {
  color: red;
}
```

```html
<p id="title" class="text">Hello</p>
```

Result: **red**, because ID has higher specificity.

### Specificity score

```text
inline style  → highest
#id           → strong
.class        → medium
element       → low
```

### Real-life scenario

If a button color is not changing, it may be because another selector has higher specificity.
