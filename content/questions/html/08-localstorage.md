---
id: html-localstorage
title: What would you store in `localStorage`, and what would you never put there?
alsoAsked: What is localStorage?
followUps:
  - q: Why is storing a JWT in `localStorage` considered risky?
    a: >-
      Any script running on the page can read it, so a single XSS bug or a compromised third-party script can steal
      the token and use it from elsewhere. An `HttpOnly` cookie cannot be read by JavaScript at all, which limits what
      an XSS attack can exfiltrate, though you then need `SameSite` and CSRF protection.
  - q: Can `localStorage` slow down a page?
    a: >-
      Yes. Its API is synchronous, so large reads and writes (and the `JSON.parse` that usually follows) block the
      main thread. It stores only strings, is capped at roughly 5 MB per origin, and `setItem` throws when the quota
      is full or storage is blocked, so wrap access in `try/catch`. For larger or structured data, use IndexedDB,
      which is asynchronous.
  - q: How do you keep a theme setting in sync across two open tabs?
    a: >-
      Listen for the `storage` event on `window`. It fires in other same-origin tabs when one tab changes
      `localStorage`, but not in the tab that made the change, so that tab updates its own UI directly.
difficulty: easy
tags: [storage]
order: 8
answer: >-
  `localStorage` is used to store small amounts of data in the browser with no automatic expiry, until it is removed
  or cleared. It is commonly used for theme, preferences, filters, or non-sensitive user settings. Do not store
  passwords, tokens, or highly sensitive data in `localStorage`.
note: >-
  The doc called `localStorage` "permanent". It has no automatic expiry, but the user, private-browsing windows and
  the browser's own storage eviction can still clear it, so never rely on it as durable storage.
---

### Definition

`localStorage` is browser storage that stores key-value data with no automatic expiry.

The data remains even after the browser is closed and reopened.

### Real-life scenario

A website can store theme preference like dark mode or light mode.

### Example

```html
<script>
  localStorage.setItem("theme", "dark");

  const theme = localStorage.getItem("theme");

  console.log(theme); // dark

  localStorage.removeItem("theme");
</script>
```

### TypeScript-style example

```ts
localStorage.setItem("userTheme", "dark");

const userTheme: string | null = localStorage.getItem("userTheme");

console.log(userTheme);
```
