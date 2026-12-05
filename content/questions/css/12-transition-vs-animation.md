---
id: css-transition-vs-animation
title: A hover effect versus a loading spinner. When do you use a transition, and when an `@keyframes` animation?
alsoAsked: Difference between CSS animation and transition
followUps:
  - q: Why animate `transform` and `opacity` instead of `top`, `left` or `width`?
    a: >-
      Changing `top`, `left` or `width` triggers layout and paint on every frame, which drops frames on slower phones.
      `transform` and `opacity` can usually be handled by the compositor without re-running layout, so they stay
      smooth even when the main thread is busy.
  - q: How do you respect users who are sensitive to motion?
    a: >-
      Put a `@media (prefers-reduced-motion: reduce)` block after your animations and remove or soften them there, for
      example a fade instead of a slide. Keep essential feedback such as a spinner, but drop large parallax, zoom or
      auto-playing effects for these users.
  - q: "Can you transition to `height: auto`, or animate an element to and from `display: none`?"
    a: >-
      Historically no, because `auto` is not a number and `display` was not animatable, so people used `max-height`
      hacks or animated `grid-template-rows` from `0fr` to `1fr`. Newer features fix both: `@starting-style` with
      `transition-behavior: allow-discrete` handles `display: none`, and `interpolate-size` handles `auto`. Check
      current browser support before relying on them.
difficulty: medium
tags: [styling]
order: 12
answer: >-
  A transition smoothly changes a property between two states and usually needs a trigger. An animation uses
  `@keyframes`, can have multiple steps, and can run automatically or repeatedly.
---

### Transition

A transition changes a property smoothly from one state to another.

```css
.button {
  background-color: blue;
  transition: background-color 0.3s ease;
}

.button:hover {
  background-color: red;
}
```

Transition needs a trigger like hover, focus, or class change.

### Animation

Animation can have multiple steps and can run automatically.

```css
.loader {
  width: 40px;
  height: 40px;
  border: 4px solid gray;
  border-top-color: black;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
```

### Real-life scenario

- Transition → button hover effect
- Animation → loading spinner
