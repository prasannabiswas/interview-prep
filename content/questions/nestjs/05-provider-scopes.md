---
id: nestjs-provider-scopes
title: One provider was switched to `Scope.REQUEST` and latency rose on endpoints that never use it directly. What happened?
followUps:
  - q: Does transient scope bubble up the same way?
    a: >-
      No. A singleton that injects a transient provider gets its own dedicated instance once, when the singleton is
      created, and stays a singleton. Transient suits helpers like a logger that wants to know its consumer, which it
      can read from the `INQUIRER` token.
  - q: How do you get a request-scoped provider in a test?
    a: >-
      `moduleRef.get()` only returns static instances and throws for scoped ones. Use `await moduleRef.resolve(Token)`,
      which builds an instance in its own DI sub-tree, and pass the same `contextId` from `ContextIdFactory.create()`
      if you need the same instance across calls.
  - q: What are durable providers?
    a: >-
      For multi-tenant apps you register a `ContextIdStrategy` that maps each request to a tenant, and providers
      declared with `scope: Scope.REQUEST, durable: true` are then created once per tenant instead of once per request.
      The docs warn it doesn't suit apps with a very large number of tenants.
difficulty: hard
tags: [performance, architecture, senior]
order: 5
answer: >-
  Nest has three scopes: DEFAULT, one shared singleton and the right choice almost always; REQUEST, a new instance for
  every incoming request; and TRANSIENT, a new instance for each consumer that injects it. Request scope bubbles up
  the injection chain: anything that depends on a request-scoped provider becomes request-scoped too, and you can't
  opt out. So one request-scoped logger injected into a shared service turns much of the graph into per-request
  allocations, which shows up as latency and GC pressure on every endpoint that uses it. For per-request data such as
  the user, tenant or correlation ID, I keep providers singleton and read it from `AsyncLocalStorage` (for example
  with `nestjs-cls`), or pass it as an argument.
---

### Definition

| Scope | Instances | Lifetime | Use it for |
| --- | --- | --- | --- |
| `Scope.DEFAULT` | One per app | App lifetime | Almost everything |
| `Scope.REQUEST` | One per request | Garbage-collected after the request | Per-request state you can't pass another way, such as multi-tenant connections |
| `Scope.TRANSIENT` | One per consumer | Lives as long as its consumer | Consumer-specific helpers, such as a logger tagged with its consumer's name |

### How bubbling hurts

```text title="Scope bubbling"
OrdersController  ->  OrdersService  ->  AuditLogger (Scope.REQUEST)
   becomes REQUEST      becomes REQUEST
```

`AuditLogger` alone looked harmless, but now Nest builds a new `OrdersService` and `OrdersController` (and everything else that depends on them in this chain) for every request to this controller.

### Request-scoped version

```ts title="tenancy/tenant-context.ts"
import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import type { Request } from 'express';

@Injectable({ scope: Scope.REQUEST })
export class TenantContext {
  constructor(@Inject(REQUEST) private readonly request: Request) {}

  get tenantId(): string | undefined {
    return this.request.header('x-tenant-id');
  }
}
```

### Singleton alternative with `AsyncLocalStorage`

```ts title="common/request-context.ts"
import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  requestId: string;
  tenantId?: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();
```

```ts title="main.ts"
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { requestContext } from './common/request-context';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use((req: Request, _res: Response, next: NextFunction) => {
    requestContext.run(
      { requestId: req.header('x-request-id') ?? randomUUID(), tenantId: req.header('x-tenant-id') },
      next,
    );
  });
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

Any singleton can now call `requestContext.getStore()?.tenantId`, and nothing is re-instantiated per request.

### Pitfalls

- **Lifecycle hooks**: request-scoped providers don't get `onModuleInit` or shutdown hooks.
- **Must-stay-singleton providers**: the docs name Passport strategies and cron jobs; in NestJS 11 WebSocket gateways must be singletons too.
- **Hidden spread**: check scopes when adding a dependency to a widely used service; one request-scoped import changes the whole chain.
- **Cost**: the docs say a well-designed app should see no more than about 5% extra latency, but deep graphs and high traffic make it worse.
