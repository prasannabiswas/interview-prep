---
id: node-express-middleware
title: Walk me through how a request flows through Express middleware. Why must the error handler take exactly four arguments?
followUps:
  - q: What happens if a middleware neither sends a response nor calls `next()`?
    a: >-
      The request hangs until the client or a proxy times out, because Express is waiting for someone to continue the
      chain. The opposite bug, calling `next()` and also sending a response, or sending twice, shows up as "Cannot set
      headers after they are sent to the client".
  - q: What does `next('route')` do?
    a: >-
      It skips the remaining handlers of the current route and moves on to the next route that matches. It only works
      in handlers registered with `app.METHOD()` or `router.METHOD()`, and is useful when a first handler decides the
      rest of that route should not run. `next('router')` similarly leaves the current router altogether.
  - q: How would you add a request ID to every log line?
    a: >-
      Add an early middleware that reads an incoming `x-request-id` header or generates one with
      `crypto.randomUUID()`, echoes it in the response headers, and creates a child logger such as
      `req.log = logger.child({ requestId })`. For code deep in the call stack that cannot see `req`, keep the ID in
      `AsyncLocalStorage`. `pino-http` does most of this for you.
difficulty: medium
tags: [networking, architecture]
order: 13
answer: >-
  Express keeps an ordered stack of middleware and route handlers, and for each request it runs the first one whose
  path and method match. Each function receives `req`, `res` and `next`, and must either end the response or call
  `next()` to pass control further down, so order matters: security headers, body parsers and auth go before routes,
  and the 404 handler and error handler go last. When anything calls `next(err)`, throws synchronously, or, in Express
  5, returns a rejected promise, Express skips the remaining normal middleware and jumps to error-handling middleware.
  It recognises that middleware by its arity, a function declared with four parameters `(err, req, res, next)`, which
  is why dropping the unused `next` parameter silently turns it into normal middleware.
---

### The chain

```text
request
  → helmet()            security headers
  → express.json()      parse the body into req.body
  → request logger      timing, request ID
  → requireAuth         401 or next()
  → GET /orders/:id     sends the response
  → 404 handler         only reached if nothing responded
  ⤷ error handler       reached from anywhere via next(err), throw, or a rejected promise
```

### Example

```js title="app.mjs"
import express from 'express';
import helmet from 'helmet';

export const app = express();

app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  const started = performance.now();
  res.on('finish', () => {
    const ms = Math.round(performance.now() - started);
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
});

app.get('/orders/:id', requireAuth, async (req, res) => {
  const order = await orders.findById(req.params.id);
  if (!order) throw new NotFoundError('Order not found');
  res.json(order);
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status < 500 ? err.message : 'Something went wrong' });
});
```

In Express 5 the `throw` inside the `async` handler reaches the error handler automatically. The `res.headersSent` check hands errors that happen mid-stream to Express's default handler, which closes the connection.

### Kinds of middleware

| Kind | Example | Registered with |
| --- | --- | --- |
| Application-level | Request logger, auth | `app.use(fn)` |
| Router-level | Everything under `/v1/orders` | `router.use(fn)`, `app.use('/v1/orders', router)` |
| Route-specific | `requireAuth`, a validator | `app.get(path, mw1, mw2, handler)` |
| Built-in | `express.json()`, `express.static()` | `app.use()` |
| Third-party | `helmet`, `cors`, `express-rate-limit` | `app.use()` |
| Error-handling | Central error formatter | `app.use((err, req, res, next) => {})`, last |

### Express 5 changes worth knowing

- Rejected promises from handlers and middleware go to the error handler, so no more `asyncHandler` wrappers.
- `req.body` is `undefined` until a body parser runs (it used to default to `{}`).
- Path syntax changed: wildcards need a name (`/*splat`), and optional segments use braces (`/:file{.:ext}`).

### Pitfalls

- **Wrong order.** Auth registered after the routes it should protect does nothing for them.
- **Linting away `next`.** Removing the "unused" fourth parameter breaks the error handler; name it `_next` if your linter complains.
- **Raising body limits globally.** `express.json()` defaults to a 100 KB limit; raise it only on the routes that need it, rather than for the whole app.
- **Forgetting `return`** after `res.status(401).json(...)` and then calling `next()` anyway.
