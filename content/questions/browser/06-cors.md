---
id: browser-cors
title: Why can a request succeed on the server yet the browser still blocks it with a CORS error?
alsoAsked: Explain CORS in simple terms
followUps:
  - q: What triggers a CORS preflight request?
    a: >-
      Anything that is not a "simple" request. That means methods other than GET, HEAD or POST, a `Content-Type` other
      than form-encoded, multipart or `text/plain` (so `application/json` triggers one), or non-safelisted headers like
      `Authorization`. The browser first sends `OPTIONS`, the server must answer with matching
      `Access-Control-Allow-Methods` and `Access-Control-Allow-Headers`, and `Access-Control-Max-Age` lets the browser
      cache that answer.
  - q: How do you send cookies with a cross-origin request?
    a: >-
      The client opts in with `credentials: 'include'` (or `withCredentials` in axios). The server must reply with
      `Access-Control-Allow-Credentials: true` and the exact origin in `Access-Control-Allow-Origin`, because `*` is not
      allowed with credentials. If the two sites are cross-site, the cookie also needs `SameSite=None; Secure`.
  - q: Is reflecting the request's `Origin` header back a good fix?
    a: >-
      Not blindly. Echoing any origin while allowing credentials lets any website make authenticated requests as your
      users and read the responses. Check the origin against an allowlist, and send `Vary: Origin` so a CDN does not
      serve one origin's CORS headers to another.
difficulty: easy
tags: [networking, security, senior]
order: 6
answer: >-
  CORS is a browser security mechanism. If a frontend app calls an API from a different origin, the backend must allow
  it using CORS headers like `Access-Control-Allow-Origin`.
note: >-
  Clarified that the browser enforces CORS by not letting the page read the response (or by a failed preflight for
  non-simple requests). The request can still reach the server, so CORS does not protect the API itself.
---

### Meaning

CORS means **Cross-Origin Resource Sharing**. It is a browser security rule that controls whether one website can call an API from another origin (domain).

### Real-life scenario

- Frontend: `https://app.com`
- Backend: `https://api.com`

The browser blocks the frontend from reading the response unless the backend allows it.
