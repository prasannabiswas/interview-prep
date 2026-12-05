---
id: system-design-error-logging
title: A page crashes for some users in Safari but works on your machine. How would you set up front-end error logging to catch it?
alsoAsked: How would you handle error logging?
followUps:
  - q: How do you get readable stack traces without exposing your source code?
    a: >-
      Generate source maps in the production build, upload them to the monitoring tool from CI tagged with the release
      version, and don't serve the `.map` files publicly. The tool un-minifies stack traces on its side. Tagging every
      event with the release also tells you which deploy introduced an error.
  - q: Where would you place error boundaries?
    a: >-
      One at the root as a last resort, plus boundaries around each route and around independent widgets, so a broken
      chart shows a fallback instead of blanking the page. Error boundaries don't catch errors in event handlers, async
      callbacks or server rendering, so those still need try/catch or the global handlers. In the Next.js App Router,
      `error.tsx` files create route-level boundaries for you.
  - q: A bad release floods the logger with one error from thousands of users. How do you keep logging useful?
    a: >-
      Group events by fingerprint (error type plus top stack frames) so one bug is one issue with a count, and sample or
      rate-limit on the client so a render loop can't send thousands of reports. Filter known noise like
      browser-extension errors, scrub personal data before sending, and alert on new issues or spikes per release rather
      than on every event.
difficulty: medium
tags: [monitoring]
order: 13
answer: >-
  I would handle error logging using global error listeners, unhandled promise rejection tracking, React Error
  Boundaries, API interceptors, and production monitoring tools like Sentry, Datadog, New Relic, or Bugsnag. I would
  also use source maps to debug minified production errors.
---

### Problem meaning

Error logging captures frontend errors in production so developers can debug real user issues.

### Real-life scenario

A page crashes for users in Safari, but it works on the developer’s machine. Error logging helps identify the issue.

### What to log

- JavaScript runtime errors
- Unhandled promise rejections
- API errors
- React component crashes
- User environment
- Route information
- Performance issues

### Architecture approach

```text
Error Logging
│
├── Global Error Handler
├── Promise Rejection Handler
├── React Error Boundary
├── API Error Interceptor
├── Logging Service
└── Monitoring Dashboard
```

### Global error handling

```ts
window.addEventListener("error", (event) => {
  console.error("Global error:", {
    message: event.message,
    file: event.filename,
    line: event.lineno,
  });
});

window.addEventListener("unhandledrejection", (event) => {
  console.error("Unhandled promise rejection:", event.reason);
});
```

### Error boundary

```tsx
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error("React error:", error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return <p>Something went wrong.</p>;
    }

    return this.props.children;
  }
}
```
