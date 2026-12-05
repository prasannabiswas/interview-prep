---
id: system-design-accessibility-at-scale
title: You own accessibility for a 200-screen enterprise app built by several teams. How do you keep it accessible at scale?
alsoAsked: How would you handle accessibility in a large app?
followUps:
  - q: How much can automated tools like axe catch?
    a: >-
      Only part of it. Automated checks reliably flag missing labels, missing alt text and contrast failures, but not
      whether focus order makes sense, announcements are understandable or a custom widget is usable by keyboard. Run
      axe in component tests (`jest-axe`) and E2E (`@axe-core/playwright`) as a baseline, and add manual keyboard and
      screen reader passes on key flows.
  - q: How does the design system help with accessibility at this scale?
    a: >-
      Fix it once and every screen inherits it: the shared `Modal` traps and returns focus, the `Select` supports arrow
      keys, and colour tokens are chosen to meet contrast ratios. Required props, such as a required `aria-label` on an
      icon-only button, push teams into the right pattern at compile time.
  - q: Which WCAG level do companies usually target?
    a: >-
      WCAG 2.1 or 2.2 Level AA. Most laws and procurement standards reference AA, for example Section 508 in the US and
      EN 301 549 in the EU. Level AAA is rarely required for a whole product because some of its criteria can't be met
      for all content.
difficulty: medium
tags: [accessibility, components]
order: 10
answer: >-
  I would handle accessibility by building accessible shared components, enforcing semantic HTML, keyboard
  navigation, focus management, ARIA where needed, color contrast checks, automated tests, and accessibility reviews
  during development.
---

### Problem meaning

Accessibility at scale means ensuring the whole application is usable by keyboard users, screen readers, and users with disabilities.

### Real-life scenario

In an enterprise app, hundreds of pages and components must be accessible consistently.

### Strategy

- Use semantic HTML
- Build accessible shared components
- Keyboard navigation
- ARIA only when needed
- Color contrast checks
- Focus management
- Screen reader testing
- Automated accessibility tests
- Accessibility review in PR process

### Example accessible button

```tsx
<button type="button" aria-label="Close modal">
  ×
</button>
```

### Example modal concerns

- Trap focus inside modal
- Close on Escape
- Return focus to trigger button
- Use `role="dialog"`
- Use `aria-labelledby`
- Prevent background scroll

### Modal example

```tsx
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
>
  <h2 id="modal-title">Delete User</h2>
  <p>Are you sure?</p>
  <button>Cancel</button>
  <button>Delete</button>
</div>
```
