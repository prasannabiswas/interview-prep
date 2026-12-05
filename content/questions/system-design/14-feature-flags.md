---
id: system-design-feature-flags
title: Walk me through how you'd roll out a risky new dashboard to internal users first, then 10% of users, then everyone.
alsoAsked: How would you handle feature flags?
followUps:
  - q: How do you keep a user in the same bucket during a percentage rollout?
    a: >-
      Bucket deterministically: hash the user id together with the flag name and map it to 0 to 99, so the same user
      gets the same answer on every device and session. Random assignment per page load would flip people between the
      old and new UI. Including the flag name keeps different flags' rollouts independent.
  - q: How do you stop the new UI from flashing in after the page has loaded?
    a: >-
      Evaluate flags before the first render: on the server for SSR pages, or bootstrap the flag values into the initial
      HTML so the first client render already knows them. If flags can only load on the client, show a neutral skeleton
      until they arrive instead of rendering the old UI and swapping it.
  - q: Flags keep piling up. How do you control the cleanup debt?
    a: >-
      Give every release flag an owner and an expiry date when it is created, and report flags that have been fully on
      for a few weeks. Removing a flag means deleting the losing code path and its tests, not just hardcoding it to
      true. Long-lived operational flags like kill switches are fine, but label them as permanent.
difficulty: medium
tags: [architecture, components]
order: 14
answer: >-
  I would implement feature flags using a central config or remote flag service. Features would be wrapped with a
  `FeatureGate` component. I would support environment, role, and percentage-based rollout, and remove old flags after
  release to avoid technical debt.
---

### Problem meaning

Feature flags allow teams to enable or disable features without deploying new code.

### Real-life scenario

A company wants to release a new dashboard only to internal users first, then 10% of users, then everyone.

### Architecture approach

```text
Feature Flag System
│
├── Flag Config
├── User Targeting
├── Environment Targeting
├── Remote Config
├── FeatureGate Component
└── Analytics
```

### Example flags

```ts
type FeatureFlags = {
  newDashboard: boolean;
  betaSearch: boolean;
  darkMode: boolean;
};

const flags: FeatureFlags = {
  newDashboard: true,
  betaSearch: false,
  darkMode: true,
};
```

### Feature gate component

```tsx
type FeatureGateProps = {
  enabled: boolean;
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

function FeatureGate({
  enabled,
  children,
  fallback = null,
}: FeatureGateProps) {
  return <>{enabled ? children : fallback}</>;
}
```

### Usage

```tsx
<FeatureGate enabled={flags.newDashboard} fallback={<OldDashboard />}>
  <NewDashboard />
</FeatureGate>
```

### Best practices

- Keep flag names clear
- Remove old flags after rollout
- Do not leave dead flags forever
- Support environment-based flags
- Support user/role-based flags
- Log flag usage
- Have safe fallback UI
