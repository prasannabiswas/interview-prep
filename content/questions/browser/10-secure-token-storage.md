---
id: browser-token-storage
title: Where would you keep access and refresh tokens in a SPA, and why not just put them in `localStorage`?
alsoAsked: How do you securely store tokens in frontend apps?
followUps:
  - q: If the refresh token is in an HttpOnly cookie, where does the access token live?
    a: >-
      In memory, such as a module variable or auth state, and it is sent in the `Authorization` header. It is lost on
      reload, so the app calls the refresh endpoint on startup; the browser sends the cookie and the app gets a new
      access token back. XSS can still use the token while the page is open, but it cannot steal a long-lived
      credential.
  - q: Doesn't putting the token in a cookie bring back CSRF?
    a: >-
      It can, because the browser attaches cookies automatically. Set `SameSite=Strict` or `Lax` explicitly (Chromium
      treats a cookie without the attribute as `Lax`, but not every browser does) and limit the refresh cookie's `Path`
      to the refresh endpoint. Endpoints that change state using cookie auth should also check a CSRF token or the
      `Origin` header.
  - q: Does an HttpOnly cookie protect you from XSS?
    a: >-
      No. It only stops scripts from reading the token; injected script can still call your API from the page, and the
      browser attaches the cookie for it. XSS has to be prevented at the source with output escaping, no raw HTML
      injection, and a Content Security Policy.
difficulty: medium
tags: [auth, security, storage, senior]
order: 10
answer: >-
  The safest approach is to store refresh tokens in HttpOnly Secure SameSite cookies so JavaScript cannot access them.
  Access tokens should be short-lived. Sensitive tokens should not be stored in localStorage if avoidable because XSS
  can expose them.
---

### Best approach

Use cookies with these flags:

- `HttpOnly`: JavaScript cannot read the cookie
- `Secure`: sent only over HTTPS
- `SameSite`: not sent on most cross-site requests, which limits CSRF

### Avoid

- Storing sensitive tokens in localStorage
- Exposing refresh tokens to JavaScript
