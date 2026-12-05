---
id: html-localstorage-sessionstorage-cookies
title: You need to keep a login session, a dark-mode preference and a half-filled multi-step form. Which storage fits each?
alsoAsked: localStorage vs sessionStorage vs cookies
followUps:
  - q: Which attributes would you set on a session cookie, and why?
    a: >-
      `HttpOnly` so JavaScript cannot read it, `Secure` so it only travels over HTTPS, and `SameSite=Lax` or `Strict`
      so most cross-site requests do not carry it, which blocks the common CSRF cases. Add a sensible `Max-Age`, and
      avoid a broad `Domain` unless subdomains really need the cookie.
  - q: Does `sessionStorage` survive a refresh, or a duplicated tab?
    a: >-
      It survives reloads and back/forward navigation within the same tab. Opening the site in a new tab starts with
      empty `sessionStorage`, while duplicating a tab copies the current values into the new tab, after which the two
      diverge.
  - q: Why not keep larger data in cookies?
    a: >-
      Every matching cookie is sent with every request to that domain, including images and API calls, so each
      round-trip gets heavier. Browsers also cap a single cookie at about 4 KB and limit how many a domain can set.
      Keep cookies for small identifiers and put bulk data in storage or on the server.
difficulty: medium
tags: [storage, auth, senior]
order: 9
answer: >-
  `localStorage` persists across browser sessions with no automatic expiry. `sessionStorage` lasts only for the
  current tab session. Both store key-value strings and should not be used for highly sensitive data. Cookies can
  have expiry and are sent to the server with requests, so they are often used for authentication and tracking.
note: >-
  The doc said `localStorage` lasts "until manually cleared". It has no automatic expiry, but private browsing and
  browser storage eviction can also clear it.
---

### Comparison

| Feature | localStorage | sessionStorage | Cookies |
| --- | --- | --- | --- |
| Expiry | No automatic expiry | Ends when tab closes | Can set expiry |
| Sent to server | No | No | Yes, with requests |
| Storage size | Larger | Larger | Small |
| Best for | Preferences | Temporary tab data | Auth/session tracking |
| Accessible by JS | Yes | Yes | Yes, unless `HttpOnly` |

### `localStorage`

Persists across browser sessions, with no automatic expiry.

```js
localStorage.setItem("theme", "dark");
```

Used for long-term browser data.

### `sessionStorage`

Clears when the browser tab closes.

```js
sessionStorage.setItem("formStep", "2");
```

Used for temporary tab-level data.

### Cookies

```html
<script>
  document.cookie = "language=en; max-age=3600; path=/";
</script>
```

Used for data that may need to be sent to the server.

### Real-life scenario

Use:

- `localStorage` → dark mode preference
- `sessionStorage` → multi-step form progress in one tab
- cookies → logged-in session
