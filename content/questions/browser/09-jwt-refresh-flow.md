---
id: browser-jwt-refresh-flow
title: Walk me through a JWT login with refresh tokens, from sign-in to a silently renewed session.
alsoAsked: How does JWT authentication work end-to-end, including refresh tokens?
followUps:
  - q: What is refresh-token rotation, and how does reuse detection work?
    a: >-
      Every refresh returns a new refresh token and invalidates the old one. If an already-used refresh token is
      presented again, the server assumes it was stolen, since both the real client and an attacker hold copies, and
      revokes the whole token family so everyone must log in again. This limits how long a stolen refresh token stays
      useful.
  - q: How do you log a user out or revoke access when JWTs are stateless?
    a: >-
      An access token can't be revoked by itself, so keep it short-lived, for example 5 to 15 minutes, and revoke the
      refresh token on the server so no new access tokens are issued. For immediate revocation, check a denylist of
      token ids (`jti`) or a per-user token version on each request, which gives up part of the stateless benefit.
  - q: Several API calls get a 401 at the same moment. How do you avoid firing several refresh requests?
    a: >-
      Keep a single in-flight refresh promise. The first 401 starts the refresh, the other failing requests wait on the
      same promise, and each is retried once with the new token. Without this, parallel refreshes race, and with
      rotation the second one sends an already-used token, which can trigger reuse detection and log the user out.
difficulty: hard
tags: [auth, security, senior]
order: 9
answer: >-
  JWT auth uses a short-lived access token for API authorization and a longer-lived refresh token to renew the session
  without asking the user to log in again. When the access token expires, the backend validates the refresh token and
  issues a new access token; if the refresh fails, the user logs in again. For security, refresh tokens should be
  stored in HttpOnly Secure cookies and rotated to reduce risk.
---

### Meaning

Access tokens are short-lived. Refresh tokens are longer-lived and used to get new access tokens.

### Flow

1. User logs in
2. Backend validates credentials
3. Backend issues access token and refresh token
4. Frontend calls APIs using access token
5. Access token expires
6. Frontend calls refresh endpoint with the refresh token
7. Backend validates refresh token
8. Backend issues new access token
9. Old refresh token may be rotated
10. If refresh fails, user logs in again
