---
id: nextjs-middleware-proxy
title: What runs before a request reaches your Next.js page, and how would you use it to keep logged-out users out of `/dashboard`?
alsoAsked: What is middleware (proxy) in Next.js?
followUps:
  - q: Is a proxy check enough to secure the dashboard?
    a: >-
      No. Treat it as a fast, optimistic check (is there a session cookie?) for redirects, and verify the session and
      permissions again where data is read: in the Server Component, Server Action or route handler. Matchers can miss
      paths, and CVE-2025-29927 showed middleware itself can be bypassed.
  - q: Why should you keep the `matcher` narrow?
    a: >-
      Without a matcher, proxy runs on every request, including static files and prefetches. Exclude paths like
      `_next/static`, `_next/image` and `favicon.ico`, and keep slow work such as database calls out of it, because
      whatever it does adds latency to every matched request.
  - q: How do you pass data from proxy to the page, for example a user id or locale?
    a: >-
      Set request headers with `NextResponse.next({ request: { headers } })` and read them with `headers()` in a Server
      Component, or set a cookie on the response. Do not trust a header the client could also send; overwrite it in
      proxy rather than appending to it.
difficulty: medium
tags: [routing, auth]
order: 13
answer: >-
  Middleware (called Proxy since Next.js 16) runs before route handling. I use it for authentication checks,
  redirects, rewrites, locale handling, and request-based routing decisions.
note: >-
  Updated for Next.js 16: the `middleware.ts` file convention is deprecated and renamed to `proxy.ts`, and the exported
  function is now named `proxy`. Interviewers still often say “middleware”.
---

### Definition

Middleware is logic that runs before a request reaches the final page or route. It is commonly used for authentication, redirects, rewrites, A/B testing, and internationalization. The official Next.js site describes middleware as a way to control incoming requests and define routing and access rules.

In Next.js 16 the same feature is called **Proxy** and lives in `proxy.ts`, but many interviewers still use the term “middleware.”

### Real-life scenario

If a user tries to access `/dashboard` without login, the proxy can redirect them to `/login`.

### Example

```ts title="proxy.ts (middleware.ts before Next.js 16)"
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get("token")?.value;
  const isDashboardRoute = request.nextUrl.pathname.startsWith("/dashboard");

  if (isDashboardRoute && !token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
```
