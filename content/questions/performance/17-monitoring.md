---
id: performance-monitoring
title: A bug only hits some Safari users in production. How would you set up monitoring to catch and debug it?
alsoAsked: How do you monitor frontend errors and applications in production?
followUps:
  - q: Should source maps be public in production?
    a: >-
      Usually not. Generate them during the build, upload them privately to the error tracker tagged with the release
      version, and don't serve the `.map` files to browsers. Stack traces are then readable in Sentry or Datadog without
      exposing your original source code.
  - q: What doesn't a React Error Boundary catch?
    a: >-
      Errors in event handlers, asynchronous code such as `setTimeout` callbacks or rejected promises, server rendering,
      and errors thrown in the boundary itself. Cover those with try/catch, the global `error` and `unhandledrejection`
      listeners, or by reporting to your tracker directly.
  - q: Your monitoring bill is growing fast. How do you cut cost without losing signal?
    a: >-
      Sample performance data and session replays, for example from 10% of sessions, while keeping all errors or at
      least every new error type. Group and rate-limit noisy errors and filter out ones caused by browser extensions.
      Send events with `navigator.sendBeacon` or `fetch` with `keepalive` when the page becomes hidden, so they are not
      lost when the tab closes.
difficulty: medium
tags: [monitoring, senior]
order: 17
answer: >-
  I monitor frontend apps using global error handlers, React Error Boundaries, error tracking tools like Sentry or
  Datadog, and source maps for readable stack traces. I also track API failures, Core Web Vitals and other real-user
  performance metrics. This helps identify production bugs that may not appear locally.
note: >-
  Google Analytics measures usage and traffic, not errors. For error monitoring use a tool like Sentry, Datadog, New Relic or Bugsnag, with source maps uploaded privately.
---

### Definition

Frontend error monitoring means collecting and tracking JavaScript errors, failed API calls, performance issues, and user-impacting bugs from real users.

### Real-life scenario

A page may work on your machine but fail for users in Safari or on slow mobile devices. Error monitoring helps detect these issues in production.

### What to monitor

- JavaScript runtime errors
- Unhandled promise rejections
- API failures
- React rendering errors
- Core Web Vitals and page load time
- User sessions and session traces
- Browser/device issues
- Memory usage
- Source map stack traces

### Basic global error tracking

```ts
window.addEventListener("error", (event: ErrorEvent) => {
  console.error("Global error:", {
    message: event.message,
    source: event.filename,
    line: event.lineno,
    column: event.colno,
  });
});

window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
  console.error("Unhandled promise rejection:", event.reason);
});
```

### React Error Boundary

```tsx
import React from "react";

type ErrorBoundaryState = {
  hasError: boolean;
};

type ErrorBoundaryProps = {
  children: React.ReactNode;
};

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("React error:", error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return <p>Something went wrong.</p>;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
```

### Tools commonly used

- Sentry
- Datadog
- New Relic
- LogRocket
- Bugsnag
- Google Analytics
- OpenTelemetry
