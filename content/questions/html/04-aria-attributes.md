---
id: html-aria-attributes
title: When is ARIA the right tool, and why should native HTML usually come first?
alsoAsked: What are ARIA attributes?
followUps:
  - q: What do people mean by "no ARIA is better than bad ARIA"?
    a: >-
      ARIA only changes what assistive technology announces; it adds no behavior. A `role="button"` on a `<div>`
      promises keyboard support the element does not have, and a wrong `aria-hidden` or a stale `aria-expanded`
      actively misleads users. Missing semantics leave users guessing, but incorrect ones send them the wrong way.
  - q: What is the difference between `aria-label`, `aria-labelledby` and `aria-describedby`?
    a: >-
      `aria-label` and `aria-labelledby` both set the accessible name; `aria-labelledby` references visible text by id
      and takes precedence when both are present. `aria-describedby` adds a description that is read after the name,
      such as a hint or an error message. Prefer visible text where possible, because voice-control users speak the
      label they see and WCAG's Label in Name rule expects the accessible name to contain it.
  - q: What does `aria-hidden="true"` do, and where does it go wrong?
    a: >-
      It removes the element and its children from the accessibility tree, which is right for decorative icons. It
      does not remove them from the tab order, so a hidden container with a focusable link inside leaves a control
      that keyboard users can reach but screen readers cannot announce. Use `inert` or `hidden` when content should be
      unreachable for everyone.
difficulty: medium
tags: [accessibility]
order: 4
answer: >-
  ARIA attributes are used to improve accessibility when native HTML is not enough. They help screen readers
  understand roles, labels, states, and relationships. However, semantic HTML should be preferred before using ARIA.
---

### Definition

ARIA means **Accessible Rich Internet Applications**. ARIA attributes give extra accessibility information to assistive technologies like screen readers.

### Real-life scenario

If you build a custom dropdown using `div` instead of native `select`, screen readers may not understand it. ARIA helps explain the role and state of that custom component.

### Example

```html
<button
  aria-expanded="false"
  aria-controls="menu"
>
  Open Menu
</button>

<ul id="menu" hidden>
  <li>Profile</li>
  <li>Settings</li>
  <li>Logout</li>
</ul>
```

### Common ARIA attributes

- `aria-label`
- `aria-labelledby`
- `aria-hidden`
- `aria-expanded`
- `aria-controls`
- `aria-describedby`

### Example with `aria-label`

```html
<button aria-label="Close modal">
  X
</button>
```

This tells the screen reader that the button closes the modal.
