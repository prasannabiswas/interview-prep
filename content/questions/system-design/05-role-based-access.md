---
id: system-design-role-based-access
title: How would you show or hide features by role without scattering `if (role === 'admin')` checks across the codebase?
alsoAsked: Design a role-based access UI
followUps:
  - q: Where should the permission list come from?
    a: >-
      From the backend, usually returned with the session or a `/me` endpoint, so client and server share one source of
      truth. A static `rolePermissions` map like the example is fine for a small app, but once admins can create custom
      roles, hardcoding it in the frontend means every role change needs a deploy.
  - q: A user's role changes while they are logged in. What happens in the UI?
    a: >-
      The UI keeps showing stale permissions until it refetches them. Refetch on window focus or a short interval, push
      a change over a real-time channel, or treat a 403 from the API as a signal to reload permissions. Because the
      server enforces every action, a stale UI is a UX bug, not a security hole.
  - q: Should you hide a forbidden button or show it disabled?
    a: >-
      Hide actions the user can never get, so the screen stays clean. Show them disabled with an explanation when the
      user could gain access, such as through an upgrade or an approval, so they know the feature exists. A natively
      `disabled` button can't receive keyboard focus, so put the explanation in visible text or use `aria-disabled`
      instead.
difficulty: medium
tags: [auth, security, components]
order: 5
answer: >-
  I would build a permission-based system instead of hardcoding roles everywhere. The UI would use permission guards
  for buttons, pages, and routes. Backend validation is still required because frontend hiding is not real security.
---

### Problem meaning

Role-based access UI means showing or hiding UI features based on the user’s role or permissions.

### Real-life scenario

An admin can see “Delete User”, but a normal user cannot.

### Architecture approach

```text
Role-Based UI
│
├── User Role
├── Permission Map
├── Permission Guard Component
├── Route Protection
├── Conditional UI Rendering
└── Backend Permission Validation
```

### Example roles

```ts
type Role = "admin" | "manager" | "user";

type Permission =
  | "user:view"
  | "user:create"
  | "user:delete"
  | "report:view";
```

### Permission map

```ts
const rolePermissions: Record<Role, Permission[]> = {
  admin: ["user:view", "user:create", "user:delete", "report:view"],
  manager: ["user:view", "report:view"],
  user: ["report:view"],
};
```

### Permission check

```ts
function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}
```

### UI guard

```tsx
type PermissionGuardProps = {
  role: Role;
  permission: Permission;
  children: React.ReactNode;
};

function PermissionGuard({
  role,
  permission,
  children,
}: PermissionGuardProps) {
  if (!hasPermission(role, permission)) {
    return null;
  }

  return <>{children}</>;
}
```

### Usage

```tsx
<PermissionGuard role="admin" permission="user:delete">
  <button>Delete User</button>
</PermissionGuard>
```
