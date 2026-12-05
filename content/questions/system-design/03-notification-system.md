---
id: system-design-notification-system
title: Design an in-app notification system with toasts and a notification center. How would you structure it on the front end?
alsoAsked: Design a notification system
followUps:
  - q: WebSocket, Server-Sent Events or polling. Which would you use for live notifications?
    a: >-
      Notifications mostly flow one way, server to client, so SSE is often enough: it runs over plain HTTP, the
      browser's `EventSource` reconnects automatically and sends `Last-Event-ID` so the server can replay what was
      missed. Choose WebSocket when the same channel also needs low-latency client-to-server messages, like chat.
      Polling every 30 to 60 seconds is a fine first version when near-real-time is acceptable.
  - q: After a reconnect, the same notification shows up twice. How do you prevent duplicates?
    a: >-
      Give every notification a server-generated id and de-duplicate by id in the store before adding it. On reconnect,
      fetch only what arrived after the last id or timestamp you saw instead of replaying everything. Reconnect with
      exponential backoff and jitter so thousands of clients don't hit the server at the same instant after an outage.
  - q: Should an error toast disappear after five seconds?
    a: >-
      Usually not. Errors that need action should stay until the user dismisses them, because auto-dismissed content can
      vanish before screen reader or slower users finish reading it. Announce errors with `role="alert"` (assertive) and
      routine confirmations with `role="status"` (polite), and pause any auto-dismiss timer while the toast is hovered
      or focused.
difficulty: medium
tags: [components, state, accessibility]
order: 3
answer: >-
  I would design notifications using a global provider or store. Toasts would be temporary, while notification center
  items would be persistent. I would support success, error, warning, and info types, real-time updates using
  WebSocket if needed, and accessibility using `aria-live`.
---

### Problem meaning

A notification system shows important messages to users, such as success, error, warning, info, or real-time alerts.

### Real-life scenario

When a user saves a form, they see “Profile updated successfully.” When payment fails, they see an error notification.

### Types of notifications

- Toast notifications
- In-app notification center
- Push notifications
- Email notifications
- Real-time notifications

### Architecture approach

```text
Notification System
│
├── Notification Provider
├── Notification Store
├── Toast Component
├── Notification Center
├── Real-time Listener
└── API Integration
```

### Practical implementation

```ts
type NotificationType = "success" | "error" | "warning" | "info";

type Notification = {
  id: string;
  type: NotificationType;
  message: string;
};

type NotificationContextValue = {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, "id">) => void;
  removeNotification: (id: string) => void;
};

function addNotification(message: string, type: NotificationType): void {
  const notification: Notification = {
    id: crypto.randomUUID(),
    message,
    type,
  };

  // Add to global notification state
}
```

### Important design points

- Auto-dismiss toast after timeout
- Allow manual close
- Support different types
- Avoid duplicate notifications
- Make notifications accessible with `aria-live`
- Store persistent notifications in backend
- Use WebSocket for real-time alerts

### Accessibility example

```tsx
<div role="status" aria-live="polite">
  Profile updated successfully
</div>
```
