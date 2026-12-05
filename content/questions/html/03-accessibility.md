---
id: html-accessibility
title: What does accessibility mean in your day-to-day front-end work, and which practices do you never skip?
alsoAsked: What is accessibility, and what are its best practices?
followUps:
  - q: Why should a screen reader user care whether you used `<button>` or a clickable `<div>`?
    a: >-
      A `<button>` is announced as a button, sits in the tab order and fires `click` on Enter and Space without extra
      code. A `<div>` with an `onclick` gets none of that, so you would need `role="button"`, `tabindex="0"` and key
      handlers to match, and teams usually miss at least one of them.
  - q: How do you manage focus when a modal opens and closes?
    a: >-
      Move focus into the modal on open, keep keyboard focus inside it, close it on Escape and return focus to the
      control that opened it. A native `<dialog>` opened with `showModal()` handles most of this and makes the rest of
      the page inert. For a custom modal, putting the `inert` attribute on the background is simpler and safer than a
      hand-written focus trap.
  - q: What did WCAG 2.2 add that affects everyday UI work?
    a: >-
      New AA criteria include Focus Not Obscured (a sticky header or cookie banner must not completely hide the
      focused element), Target Size Minimum (pointer targets of at least 24 by 24 CSS pixels, or enough spacing around
      smaller ones) and Dragging Movements (offer a non-drag alternative). Accessible Authentication also means a
      login must not depend on memorizing or retyping codes, so allow paste and password managers.
difficulty: hard
tags: [accessibility, senior]
order: 3
answer: >-
  Accessibility means building websites that can be used by all users, including users with visual, motor, hearing,
  or cognitive disabilities, and screen reader and keyboard users. We improve accessibility by using semantic HTML,
  proper labels, alt text, keyboard support, focus management, correct heading structure, proper contrast, and ARIA
  only when native HTML is not enough.
---

### Definition

Accessibility means making websites usable for everyone, including people with disabilities.

This includes users who depend on:

- Screen readers
- Keyboard navigation
- Voice control
- High contrast mode
- Captions
- Alternative text

### Best practices

- Use semantic HTML
- Use proper labels
- Support keyboard navigation
- Maintain focus management
- Use alt text for images
- Ensure color contrast
- Use ARIA only when needed
- Test with screen readers
- Do not remove focus outline blindly

### Real-life scenario

A blind user may use a screen reader to read a webpage. If images do not have `alt` text or buttons are not properly labeled, the user cannot understand the page.

### Example

Bad:

```html
<img src="profile.jpg">
<button></button>
```

Good:

```html
<img src="profile.jpg" alt="User profile picture">

<button type="button">
  Submit Form
</button>
```

### Label example

```html
<label for="email">Email</label>
<input id="email" type="email" />
```
