---
id: system-design-theming-dark-mode
title: How would you build theming so the app supports light, dark and brand themes without editing every component?
alsoAsked: How would you handle theming/dark mode?
followUps:
  - q: How do you avoid a flash of the wrong theme on page load?
    a: >-
      Decide the theme before first paint. A tiny blocking inline script in `<head>` reads the saved choice or
      `prefers-color-scheme` and sets `data-theme` on `<html>` before the body renders, or the server renders the
      attribute from a cookie. Because the script changes `<html>` before React hydrates, add `suppressHydrationWarning`
      to that element.
  - q: Why should components use `--color-surface` rather than `--gray-900`?
    a: >-
      Semantic tokens describe purpose, so a theme only remaps what `--color-surface` points to and components never
      change. If components use raw palette values, dark mode means editing every component, and each brand theme means
      doing it again.
  - q: How do you follow the OS setting but still let users override it?
    a: >-
      Offer light, dark and system. For system, follow `prefers-color-scheme` and listen for changes with
      `matchMedia(...).addEventListener('change', ...)`, and store only an explicit choice so system users keep tracking
      the OS. Also set the CSS `color-scheme` property so native form controls and scrollbars match the theme.
difficulty: medium
tags: [styling, accessibility]
order: 12
answer: >-
  I would build theming using design tokens and CSS variables. A theme provider or root attribute would switch between
  light and dark mode. I would persist user preference, respect system preference, and ensure accessibility contrast
  in all themes.
---

### Problem meaning

Theming allows the UI appearance to change based on brand, user preference, or dark/light mode.

### Real-life scenario

A user can switch between light mode and dark mode in settings.

### Architecture approach

```text
Theme System
│
├── Design Tokens
├── CSS Variables
├── Theme Provider
├── User Preference
├── System Preference
└── Persistent Storage
```

### CSS variables

```css
:root {
  --color-bg: #ffffff;
  --color-text: #111111;
  --color-primary: #2563eb;
}

[data-theme="dark"] {
  --color-bg: #111111;
  --color-text: #ffffff;
  --color-primary: #60a5fa;
}
```

### Usage

```css
body {
  background-color: var(--color-bg);
  color: var(--color-text);
}

.button {
  background-color: var(--color-primary);
}
```

### React theme toggle

```ts
function setTheme(theme: "light" | "dark"): void {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);
}
```

### Important concerns

- Avoid flash of wrong theme
- Use system preference
- Persist user choice
- Use design tokens
- Test contrast in both themes
- Support brand themes if needed
