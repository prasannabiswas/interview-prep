---
id: browser-security-vulnerabilities
title: You're reviewing a React app before launch. Which front-end security risks would you check, and how do you prevent each?
alsoAsked: Which frontend security vulnerabilities should developers know?
followUps:
  - q: React escapes output by default. How can XSS still happen in a React app?
    a: >-
      Through `dangerouslySetInnerHTML` with unsanitised input, `href` or `src` values built from user input without
      checking the URL scheme, direct DOM writes such as `innerHTML` on a ref, and server data embedded in a `<script>`
      tag without escaping. Sanitise HTML with a library like DOMPurify and allow only safe URL schemes such as `https`
      in user-supplied links.
  - q: How does a Content Security Policy limit XSS?
    a: >-
      It tells the browser which sources may run scripts, load styles or receive requests, so injected inline scripts
      and scripts from unknown domains are blocked. A strict policy uses nonces or hashes with `'strict-dynamic'`
      instead of long domain allowlists and avoids `'unsafe-inline'`. Roll it out with
      `Content-Security-Policy-Report-Only` first to collect violations without breaking the site.
  - q: What is clickjacking, and how do you prevent it?
    a: >-
      An attacker loads your site in an invisible iframe and tricks users into clicking buttons on it. Prevent it with
      the CSP `frame-ancestors` directive, for example `frame-ancestors 'self'`, or the older `X-Frame-Options: DENY`
      header. When both are present, modern browsers follow `frame-ancestors`.
difficulty: hard
tags: [security, senior]
order: 11
answer: >-
  Frontend developers should understand XSS, CSRF, insecure token storage, CORS issues, clickjacking, dependency
  vulnerabilities, and sensitive data exposure. Security should be handled with safe rendering, secure cookies, CSP,
  validation, and dependency scanning.
---

### Important vulnerabilities

- XSS
- CSRF
- Clickjacking
- Insecure token storage
- CORS misconfiguration
- Dependency vulnerabilities
- Open redirects
- Sensitive data exposure
- Injection through unsafe HTML

### XSS example

Dangerous:

```tsx
<div dangerouslySetInnerHTML={{ __html: userInput }} />
```

### Prevention

- Escape user input
- Avoid unsafe HTML injection
- Use CSP
- Use HttpOnly cookies
- Validate data on backend
- Use SameSite cookies
- Audit dependencies
