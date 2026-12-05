---
id: system-design-micro-frontends
title: Five teams want to ship parts of one large web app independently. How would you design a micro-frontend architecture for them?
alsoAsked: Design a micro frontend architecture
followUps:
  - q: What goes wrong with React when you share it through Module Federation?
    a: >-
      If the shell and a remote load different copies of React, hooks fail with "Invalid hook call" and context from the
      shell is invisible to the remote. Declare `react` and `react-dom` as `shared` with `singleton: true` and a
      `requiredVersion`, and agree on one major version across teams, because a singleton can only be one version at
      runtime.
  - q: How do the shell and remotes share auth and routing without tight coupling?
    a: >-
      The shell owns login and top-level routing: it maps URL prefixes like `/billing/*` to a remote and passes a small,
      versioned contract such as the current user, a `getToken` function and a navigate function. Remotes handle their
      own nested routes and never read the shell's internal store. Cross-app events go through custom DOM events or a
      thin event bus rather than shared global state.
  - q: When would you advise against micro frontends?
    a: >-
      When one or two teams ship a single product. The overhead of duplicate dependencies, runtime version skew, harder
      end-to-end testing and drifting UX outweighs the benefit. A monorepo with well-separated feature packages and one
      deploy gives most of the ownership benefits for far less cost.
difficulty: hard
tags: [architecture, tooling]
order: 6
answer: >-
  I would use a shell application to handle authentication, layout, navigation, and shared dependencies. Each micro
  frontend would own a business domain and be independently deployed. Shared UI components would come from a
  versioned design system package.
---

### Problem meaning

Micro frontend architecture splits a large frontend application into smaller independently developed and deployed frontend apps.

### Real-life scenario

A large enterprise app may have separate teams for dashboard, billing, reports, user management, and settings. Each team can own one frontend module.

### Architecture approach

```text
Shell App
│
├── Auth
├── Navigation
├── Shared Layout
├── Shared Design System
│
├── Remote App: Dashboard
├── Remote App: Billing
├── Remote App: Reports
└── Remote App: Settings
```

### Common approaches

- Module Federation
- Single-SPA
- Iframe-based integration
- Build-time package integration
- Route-based integration

### Key concerns

- Shared authentication
- Shared design system
- Routing coordination
- Versioning shared packages
- Independent deployment
- Error isolation
- Performance
- Consistent user experience

### Example concept

```text
/shell
  loads /dashboard remote
  loads /billing remote
  loads /reports remote
```
