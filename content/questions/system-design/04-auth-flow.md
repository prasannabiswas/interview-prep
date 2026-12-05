---
id: system-design-auth-flow
title: Walk me through the login flow you'd build for a React app, from the form to protected routes and logout.
alsoAsked: Design a login/authentication flow
followUps:
  - q: The access token expires while the user is filling in a long form. How should the app handle it?
    a: >-
      Use a short-lived access token plus a refresh token in an HttpOnly cookie, and refresh silently in an API
      interceptor when a request returns 401, then retry the original request. Queue concurrent requests behind one
      in-flight refresh so ten parallel 401s don't trigger ten refreshes. If the refresh fails, save the form as a draft
      before redirecting to login.
  - q: If the session lives in an HttpOnly cookie, how do you protect against CSRF?
    a: >-
      Set the cookie with `Secure` and `SameSite=Lax` or `Strict`, which stops most cross-site requests from carrying
      it. For state-changing requests, add a CSRF token (synchronizer or double-submit pattern) or check the `Origin`
      header on the server. HttpOnly protects the token from being read by XSS, and SameSite plus CSRF tokens cover the
      forged-request side.
  - q: How do you avoid a flash of the dashboard before an unauthenticated user is redirected?
    a: >-
      Don't render protected content until the session check finishes. Show a loading state while `loading` is true,
      which the `AuthState` type already models. Better still, check the session on the server (for example in Next.js
      `proxy.ts` or the page's Server Component) so the redirect happens before any protected HTML is sent.
difficulty: medium
tags: [auth, security]
order: 4
answer: >-
  I would design authentication with a login form, API service, secure session handling, global auth state, protected
  routes, logout flow, and role-based redirects. For security, I would prefer HttpOnly cookies and always validate
  permissions on the backend too.
---

### Problem meaning

Authentication flow manages user login, logout, session storage, protected routes, and token handling.

### Real-life scenario

A user logs in with email and password. After successful login, they access a dashboard. If not logged in, they are redirected to login.

### Architecture approach

```text
Auth Flow
│
├── Login Page
├── Auth API Service
├── Token / Session Storage
├── Auth Context or Store
├── Protected Routes
├── Role-based Redirect
└── Logout Flow
```

### Practical flow

1. User enters email/password
2. Frontend validates form
3. API request sent to backend
4. Backend verifies credentials
5. Backend returns session/token
6. Frontend stores auth state
7. User is redirected to dashboard
8. Protected routes check auth state

### Example auth type

```ts
type User = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "user";
};

type AuthState = {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
};
```

### Protected route logic

```tsx
function ProtectedRoute({
  isAuthenticated,
  children,
}: {
  isAuthenticated: boolean;
  children: React.ReactNode;
}) {
  if (!isAuthenticated) {
    return <p>Please login first</p>;
  }

  return <>{children}</>;
}
```

### Important security points

- Prefer HttpOnly secure cookies for tokens
- Do not store sensitive tokens in `localStorage` if avoidable
- Handle token expiry
- Handle logout properly
- Protect routes on frontend and backend
- Show proper loading state while checking session
