---
id: browser-authn-vs-authz
title: A logged-in user gets a 403 on the admin page. Is that authentication or authorization, and how do the two differ?
alsoAsked: Authentication vs authorization
followUps:
  - q: When should an API return 401, and when 403?
    a: >-
      `401 Unauthorized` means the request is not authenticated, for example a missing or expired token, so the client
      should refresh the token or send the user to log in. `403 Forbidden` means the user is known but lacks permission,
      so retrying with the same credentials won't help. Frontends usually start the refresh flow on 401 and show an
      access-denied screen on 403.
  - q: If you hide the admin button from normal users, is that enough?
    a: >-
      No. Hiding UI only improves the experience, because anyone can call the API directly with their own token. Every
      endpoint must check permissions on the server, ideally per resource, so a user can't read someone else's order
      just by changing the id in the URL, which is an IDOR bug.
  - q: Where should the frontend get role or permission data from?
    a: >-
      From the server, for example a `/me` endpoint or claims in the access token, and only to decide what to show.
      Treat it as a hint that can go stale when roles change mid-session, and rely on the API's 401 and 403 responses as
      the source of truth.
difficulty: easy
tags: [auth, security, senior]
order: 8
answer: >-
  Authentication verifies identity. Authorization checks permissions after identity is verified.
---

### Authentication

Who are you?

**Example:** Login with email and password.

### Authorization

What are you allowed to do?

**Example:** Admin can delete users, normal user cannot.
