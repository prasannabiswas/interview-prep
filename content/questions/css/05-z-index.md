---
id: css-z-index
title: "A modal with `z-index: 9999` still renders under the header. What would you check?"
alsoAsked: How does z-index work?
followUps:
  - q: What creates a new stacking context?
    a: >-
      Common triggers are a positioned element with a `z-index` other than `auto`, `position: fixed` or `sticky`,
      `opacity` below 1, `transform`, `filter`, `will-change` on those properties, `isolation: isolate`, and a flex or
      grid item with a `z-index`. Children's `z-index` values only compete inside their own context, so a child with
      9999 can never rise above an element that already sits above its parent's context.
  - q: "Why would you add `isolation: isolate` to a component?"
    a: >-
      It creates a stacking context without changing positioning or adding a `z-index`, so the component's internal
      layers, such as a `z-index: 1` overlay inside a card, stay contained and cannot leak above the site header. It
      is a cleaner fix than raising z-index values across the codebase.
  - q: How do teams stop z-index values escalating to 99999?
    a: >-
      Define a small scale as tokens or CSS custom properties (for example dropdown, sticky, modal, toast) and only
      use those. Modern UI can also sidestep the problem: `<dialog>` opened with `showModal()` and elements using the
      `popover` attribute render in the top layer, above everything regardless of z-index.
difficulty: medium
tags: [layout, styling]
order: 5
answer: >-
  `z-index` controls which element appears on top. It works on positioned elements (and on flex or grid items) and is
  affected by stacking context. Higher `z-index` appears above lower `z-index`.
note: >-
  The doc said `z-index` works only on positioned elements. It also applies to flex and grid items, even with
  `position: static`.
---

### Definition

`z-index` controls the stacking order of positioned elements on the z-axis.

Higher `z-index` appears above lower `z-index`.

### Example

```css
.modal {
  position: fixed;
  z-index: 1000;
}

.dropdown {
  position: absolute;
  z-index: 100;
}
```

The modal appears above the dropdown.

### Important rule

`z-index` works only on positioned elements, plus flex and grid items:

```css
position: relative;
position: absolute;
position: fixed;
position: sticky;
```

### Real-life scenario

A modal should appear above the full page. A dropdown should appear above a card but below a modal.
