---
id: node-testing-apis
title: How would you test an Express API with `node:test` or Jest and Supertest, and where do you draw the line on mocking?
followUps:
  - q: How do you control time in a `node:test` test?
    a: >-
      Call `t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })` in the test, then `t.mock.timers.tick(ms)` to move
      time forward, and due timers fire synchronously. Using the test context's `t.mock` means the fake timers are
      reset when the test ends. Jest's equivalent is `jest.useFakeTimers()` with `jest.advanceTimersByTime()`.
  - q: How do you mock an outgoing HTTP call made with `fetch`?
    a: >-
      In order of preference: inject the client so tests pass a fake, intercept at the network layer with undici's
      `MockAgent` and `setGlobalDispatcher`, or use a library such as MSW or `nock`. Avoid ad hoc reassignments of
      `globalThis.fetch` across many tests, because they leak between tests and rarely check the request that was sent.
  - q: Why are tests that share one database flaky, and how do you fix that?
    a: >-
      Tests leave rows behind or depend on each other's data, and parallel workers race on the same tables. Give each
      test a clean state by wrapping it in a transaction that rolls back, truncating tables in `beforeEach`, or using a
      separate schema or database per worker, and create the data each test needs inside that test with small
      factories.
difficulty: medium
tags: [testing]
order: 22
answer: >-
  I export the Express `app` from a factory, separate from the file that calls `listen()`, so Supertest can send real
  HTTP requests to it in-process without opening a port. Most of the value comes from integration tests at that level,
  covering routing, validation, middleware and error handling together, ideally against a real test database in Docker
  or Testcontainers that is reset between tests. I mock at the boundaries the test does not own, such as payment
  gateways, email and SMS providers, other services' APIs and the clock, and keep mock-heavy unit tests for pure
  business logic. The runner matters less: Node's built-in `node:test` now covers describe and it, mocks, fake timers,
  snapshots, coverage and watch mode with no dependencies, while Jest or Vitest add a richer ecosystem.
---

### Separate the app from the server

```js title="src/app.mjs"
import express from 'express';
import { z } from 'zod';

const OrderBody = z.strictObject({
  sku: z.string().min(1),
  quantity: z.int().min(1).max(100),
});

export function createApp({ payments, orders }) {
  const app = express();
  app.use(express.json());

  app.post('/v1/orders', async (req, res) => {
    const parsed = OrderBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'INVALID_BODY' });

    const order = await orders.create(parsed.data);
    const payment = await payments.charge(order.id, order.total);
    res.status(201).json({ ...order, status: payment.status === 'succeeded' ? 'paid' : 'pending' });
  });

  return app;
}
```

```js title="src/server.mjs"
import { createApp } from './app.mjs';
import { payments } from './payments.mjs';
import { orders } from './orders-repo.mjs';

createApp({ payments, orders }).listen(process.env.PORT ?? 3000);
```

Passing dependencies into `createApp` is what makes mocking easy without module-mocking tricks.

### An integration test with `node:test` and Supertest

```js title="test/orders.test.mjs"
import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.mjs';

describe('POST /v1/orders', () => {
  let app;
  let payments;

  beforeEach(() => {
    payments = { charge: mock.fn(async () => ({ id: 'pay_1', status: 'succeeded' })) };
    const orders = { create: mock.fn(async (input) => ({ id: 'ord_1', total: 49900, ...input })) };
    app = createApp({ payments, orders });
  });

  it('creates an order and charges once', async () => {
    const res = await request(app)
      .post('/v1/orders')
      .send({ sku: 'sku_123', quantity: 2 })
      .expect(201);

    assert.equal(res.body.status, 'paid');
    assert.equal(payments.charge.mock.callCount(), 1);
    assert.deepEqual(payments.charge.mock.calls[0].arguments, ['ord_1', 49900]);
  });

  it('rejects an invalid quantity without charging', async () => {
    const res = await request(app)
      .post('/v1/orders')
      .send({ sku: 'sku_123', quantity: 0 })
      .expect(400);

    assert.equal(res.body.error, 'INVALID_BODY');
    assert.equal(payments.charge.mock.callCount(), 0);
  });
});
```

Run it with `node --test`, add `--watch` while developing, and `--experimental-test-coverage` for a coverage report. Here `orders` is faked for brevity; in a fuller integration suite it would be the real repository on a test database.

### Faking time

```js title="test/retry.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('retries after the back-off delay', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const retry = t.mock.fn();

  setTimeout(retry, 5_000);
  t.mock.timers.tick(4_999);
  assert.equal(retry.mock.callCount(), 0);

  t.mock.timers.tick(1);
  assert.equal(retry.mock.callCount(), 1);
});
```

### What to mock

| Dependency | Mock it? | Why |
| --- | --- | --- |
| Your own routes, middleware, validation | No | That is what the test is checking |
| Your database | Prefer real (Docker, Testcontainers) | Mocks miss SQL errors, constraints and transactions |
| Payment, SMS, email providers | Yes | Cost, side effects, rate limits |
| Other teams' HTTP APIs | Yes, plus contract tests | They are outside your control |
| Time and randomness | Yes | Deterministic tests |

### `node:test` vs Jest at a glance

| | `node:test` | Jest |
| --- | --- | --- |
| Install | Built in | Dependency plus config |
| Mocks | `mock.fn`, `mock.method`, `mock.timers` | `jest.fn`, `jest.spyOn`, `jest.mock`, fake timers |
| ES modules and TypeScript | Native ESM; `.ts` via Node's type stripping | Needs transforms; ESM support still takes extra setup |
| Ecosystem | Smaller | Large: matchers, reporters, editor plugins |

### Pitfalls

- **Calling `app.listen()` in the module the tests import**, which leaves open handles and port clashes.
- **Asserting on implementation details**, such as which internal function was called, instead of the HTTP response and resulting state.
- **Leftover state between tests**, such as module-level caches or rows in a shared database.
- **Only testing the happy path.** Validation failures, 404s, conflicts and downstream errors are where bugs hide.
