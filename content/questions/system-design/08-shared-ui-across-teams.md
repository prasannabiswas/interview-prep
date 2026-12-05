---
id: system-design-shared-ui-across-teams
title: Every team in your company has built its own buttons and modals. How would you get them all onto shared components?
alsoAsked: How would you handle common UI components across teams?
followUps:
  - q: Would you keep the shared UI package in a monorepo or in its own repo?
    a: >-
      A monorepo lets the design-system team change a component and fix every consumer in the same PR, with CI running
      the affected apps' tests, so breaking changes are cheap. A separate repo published to a private registry suits
      apps that live elsewhere or release on their own schedule, but every upgrade becomes a manual version bump. Many
      companies keep the library in a monorepo and still publish versioned packages.
  - q: A team needs a variant the shared `Button` doesn't support and has a deadline. What do you do?
    a: >-
      Let them wrap or compose the shared component locally to unblock the release, and raise a request with the
      design-system team. If other teams need the same variant, it is added to the library properly and the local copy
      is deleted. What you want to avoid is a silent fork that drifts.
  - q: How do you know whether teams are actually adopting the library?
    a: >-
      Measure it: scan repos for imports from `@company/ui` versus local look-alikes, and track which version each app
      is on. Low adoption usually points to missing components, weak docs or painful upgrades, which the design-system
      team should treat as product problems to fix.
difficulty: medium
tags: [components, architecture]
order: 8
answer: >-
  I would create a shared UI package with Storybook documentation, design tokens, accessibility standards, versioning,
  and contribution guidelines. Teams should consume common components from the package instead of recreating them.
---

### Problem meaning

This checks how you maintain UI consistency when multiple teams work on different parts of an app.

### Real-life scenario

If five teams create five different buttons, the product looks inconsistent.

### Architecture approach

```text
Shared Design System
│
├── Design Tokens
├── Component Library
├── Storybook Documentation
├── Accessibility Guidelines
├── Versioned Package
└── Contribution Process
```

### Practical package example

```text
@company/ui
@company/icons
@company/theme
@company/hooks
```

### Usage

```tsx
import { Button, Modal, Input } from "@company/ui";

function UserForm() {
  return (
    <form>
      <Input label="Name" />
      <Button variant="primary">Save</Button>
    </form>
  );
}
```

### Governance

- Create contribution guidelines
- Code review by design system team
- Use semantic versioning
- Publish changelog
- Maintain migration guide
- Write visual regression tests
