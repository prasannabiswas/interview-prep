---
id: node-error-handling
title: How do you tell operational errors from programmer errors, and what should your service do on `uncaughtException` or `unhandledRejection`?
followUps:
  - q: Why not just log the error in `uncaughtException` and keep serving?
    a: >-
      Because the process may now be in an unknown state: a transaction half-applied, a lock never released, a pool
      with a broken connection. The Node docs say it is not safe to resume normal operation after `uncaughtException`.
      Restarting is cheap when several instances sit behind a load balancer, while a zombie process can corrupt data or
      hang requests for hours.
  - q: How do you make sure async errors in Express reach your error handler?
    a: >-
      Express 5 forwards rejected promises from `async` handlers and middleware to the error handler automatically. In
      Express 4 you must catch and call `next(err)` yourself, wrap handlers in a helper, or use `express-async-errors`.
      Errors thrown inside callbacks such as `setTimeout` or a raw event listener bypass Express entirely and need
      their own handling.
  - q: Why does adding a `process.on('unhandledRejection')` logger make things worse?
    a: >-
      By default, Node turns an unhandled rejection into an uncaught exception and exits. Once you register an
      `unhandledRejection` listener, that default no longer applies, so a handler that only logs keeps a broken process
      running. Either rethrow from the handler or skip it and handle everything in `uncaughtException`, which receives
      the rejection with `origin` set to `'unhandledRejection'`.
difficulty: hard
tags: [architecture, monitoring, senior]
order: 12
answer: >-
  Operational errors are expected failures in a correct program, such as a timeout, a refused connection, invalid input
  or a missing record. I handle them where they happen, by retrying, returning a proper 4xx or 5xx, or degrading.
  Programmer errors are bugs, like reading a property of `undefined`, and the code cannot safely recover from them, so
  the right move is to fix the code. `uncaughtException` and `unhandledRejection` are last-resort hooks: I log the error
  with context, report it to error tracking, attempt a short graceful shutdown and exit with a non-zero code, so the
  process manager or Kubernetes starts a clean instance. Since Node 15 an unhandled rejection crashes the process by
  default, which is the behaviour you want.
---

### Two kinds of errors

| | Operational | Programmer |
| --- | --- | --- |
| Examples | `ECONNREFUSED`, timeouts, validation failures, 404, duplicate key | `TypeError` on `undefined`, wrong arguments, missing `await`, logic bugs |
| Cause | Environment, user input, a downstream service | Our code |
| Response | Handle: retry, return 4xx or 5xx, fall back | Log, crash, restart, fix the bug |

### Error classes that carry meaning

```ts title="errors.ts"
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly isOperational = true;

  constructor(message: string, status: number, code: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, options?: ErrorOptions) {
    super(`${resource} not found`, 404, 'NOT_FOUND', options);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, 409, 'CONFLICT', options);
  }
}
```

Wrap low-level errors with `cause` so logs keep the full chain: `throw new ConflictError('Email already registered', { cause: dbError })`.

### Central handling in an API

Route handlers throw; one error middleware turns errors into responses. Known `AppError`s map to their status and code. Anything else is treated as a bug: a 500 with a generic message, the stack only in logs.

```ts title="error-middleware.ts"
import type { ErrorRequestHandler } from 'express';
import { AppError } from './errors.ts';

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }

  req.log.error({ err }, 'unexpected error');
  res.status(500).json({ error: 'INTERNAL', message: 'Something went wrong' });
};
```

Here `req.log` is a per-request logger such as the one `pino-http` attaches.

### Process-level safety net

```js title="crash-handler.mjs"
process.on('uncaughtException', (err, origin) => {
  logger.fatal({ err, origin }, 'fatal error, shutting down');

  setTimeout(() => process.exit(1), 10_000).unref();
  server.close(() => process.exit(1));
});
```

With no `unhandledRejection` listener, an unhandled rejection arrives here with `origin === 'unhandledRejection'`. The handler stops accepting connections, gives in-flight requests up to 10 seconds, then exits with code 1 so the orchestrator restarts the process.

### Pitfalls

- **Empty `catch {}` blocks** that hide operational errors until they become data bugs.
- **Throwing strings or plain objects.** They have no stack trace; always throw `Error` instances.
- **Forgetting `await`.** `return saveOrder()` inside `try` without `await` lets the rejection escape the `catch`.
- **Leaking internals.** Sending `err.stack` or SQL messages to clients helps attackers; log them instead.
- **Exiting before logs flush.** Asynchronous loggers may lose the last lines if you call `process.exit()` immediately; close or flush the logger first.
