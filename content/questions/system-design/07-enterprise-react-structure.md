---
id: system-design-enterprise-react-structure
title: Your React app now has 40 developers working in it. How would you structure the codebase so it keeps scaling?
alsoAsked: How would you structure a large enterprise React app so it scales?
followUps:
  - q: How do you stop features from importing each other's internals?
    a: >-
      Give each feature a public entry point (an `index.ts`) and enforce boundaries with lint rules such as
      `no-restricted-imports` or `eslint-plugin-boundaries`, so `features/users` can't reach into
      `features/reports/components`. Code moves to `shared/` only when a second feature genuinely needs it. In a
      monorepo, Nx module-boundary rules do the same between packages.
  - q: When would you move from one app with feature folders to a monorepo with packages?
    a: >-
      When parts need their own ownership, versioning or release, for example a shared UI library or several apps
      reusing the same API client. pnpm workspaces with Turborepo or Nx keep cross-package changes in one PR and cache
      builds and tests so CI only reruns what changed. Before that point, one app with clear feature folders is simpler.
  - q: How would you tell whether the architecture is actually working?
    a: >-
      Track signals the team feels: CI and build time, bundle size per route, Core Web Vitals and production error
      rates. If a small change routinely touches files across many features, the boundaries are wrong. Bundle-size and
      Lighthouse budgets in CI catch regressions before they ship.
difficulty: hard
tags: [architecture, senior]
order: 7
answer: >-
  I would structure a large React app by features, not by file type only. Each feature would contain its components,
  hooks, services, and types, and shared reusable code would live in a shared folder. To keep it scalable I would add
  TypeScript, a reusable component library, a clear API layer, scalable state management, route-level code splitting,
  testing, accessibility standards, error logging, and performance monitoring. This improves scalability, ownership,
  and maintainability.
---

### Problem meaning

This question checks whether you can organize a frontend app so it stays scalable and maintainable. Interviewers also ask it as “How would you architect a scalable frontend application?”

### Recommended structure

```text
src/
├── app/
│   ├── providers/
│   ├── routes/
│   └── store/
│
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── users/
│   └── reports/
│
├── shared/
│   ├── components/
│   ├── hooks/
│   ├── utils/
│   ├── constants/
│   └── types/
│
├── services/
│   ├── apiClient.ts
│   └── interceptors.ts
│
└── styles/
    ├── globals.css
    └── tokens.css
```

### Feature folder example

```text
features/users/
├── components/
├── hooks/
├── services/
├── types/
├── utils/
└── UsersPage.tsx
```

### Important principles

- Feature-based structure
- Shared components separated
- Business logic separated from UI
- API logic separated
- Types colocated with features
- Reusable hooks
- Consistent naming
- Testing strategy

### Architecting for scale

- Reusable component library
- TypeScript
- Clear API layer
- Scalable state management
- Route-level code splitting
- Centralized error handling
- Role-based access
- Accessibility standards
- Performance monitoring
- CI/CD checks
