---
id: nestjs-middleware-guards-interceptors-pipes
title: Request IDs, role checks, response wrapping and input parsing. Which of middleware, guard, interceptor and pipe owns each, and why?
followUps:
  - q: Why not do authorization in middleware?
    a: >-
      Middleware runs before Nest has matched a handler and gets no `ExecutionContext`, so it can't read metadata such
      as `@Roles()` or `@Public()`. It is also HTTP-only, while guards also protect GraphQL resolvers, WebSocket gateways
      and microservice handlers.
  - q: Can an interceptor stop the handler from running?
    a: >-
      Yes. If `intercept()` returns its own Observable, such as `of(cachedValue)`, without calling `next.handle()`, the
      handler never runs. That is exactly how a cache interceptor short-circuits.
  - q: When would you write a custom pipe instead of using `ValidationPipe`?
    a: >-
      For a single parameter with its own parsing rule, such as normalising a phone number or a slug. Built-ins already cover the common cases, including `ParseIntPipe`, `ParseUUIDPipe`,
      `ParseEnumPipe`, `ParseArrayPipe` and `DefaultValuePipe`.
difficulty: medium
tags: [architecture]
order: 8
answer: >-
  I choose by what each layer can see. Middleware is Express-style `(req, res, next)` and doesn't know which handler
  will run, so it suits raw HTTP concerns such as request IDs, helmet or CORS. Guards return a boolean and get the
  `ExecutionContext` with the route's metadata, so authentication and role checks go there. Interceptors wrap the
  handler as an RxJS stream, so they own before-and-after logic: latency logs, response wrapping, caching and
  timeouts. Pipes receive one argument and either return a transformed value or throw, so they own validation and
  parsing such as `ParseIntPipe`, while exception filters turn errors into responses.
---

### Comparison

| Layer | Interface | Knows the handler and metadata? | Can stop the request? | Typical uses | Outside HTTP? |
| --- | --- | --- | --- | --- | --- |
| Middleware | `NestMiddleware.use(req, res, next)` | No | Yes, by not calling `next()` | Request ID, helmet, CORS, cookies | No |
| Guard | `CanActivate.canActivate(context)` | Yes | Yes, `false` gives 403 | Authentication, roles, feature flags | Yes |
| Interceptor | `NestInterceptor.intercept(context, next)` | Yes | Yes, by returning its own Observable | Logging, response mapping, caching, timeouts | Yes |
| Pipe | `PipeTransform.transform(value, metadata)` | Only the argument's metadata | Yes, by throwing | Validation, type conversion | Yes |
| Exception filter | `ExceptionFilter.catch(exception, host)` | Via the host | No, it runs after a failure | Error response shape, error logging | Yes |

So for the four jobs in the question: request IDs go in middleware, role checks in a guard, response wrapping in an interceptor, and input parsing in a pipe.

### Middleware example

```ts title="common/middleware/request-id.middleware.ts"
import { randomUUID } from 'node:crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const id = req.header('x-request-id') ?? randomUUID();
    res.setHeader('x-request-id', id);
    next();
  }
}
```

```ts title="app.module.ts"
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';

@Module({})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('{*splat}');
  }
}
```

NestJS 11 runs on Express 5, where wildcards must be named, hence `'{*splat}'` rather than `'*'`.

### Pipe example

```ts title="common/pipes/normalize-phone.pipe.ts"
import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class NormalizePhonePipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const digits = (value ?? '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (!/^\d{10}$/.test(digits)) {
      throw new BadRequestException('phone must be a 10-digit mobile number');
    }
    return digits;
  }
}
```

Used as `@Param('phone', NormalizePhonePipe) phone: string`, so `+91 98300 12345` and `9830012345` reach the handler as the same value.

### Pitfalls

- **Auth in interceptors**: they run after guards, so guards can't rely on anything an interceptor sets.
- **Business rules in pipes**: a pipe should validate shape, not check the database for permissions.
- **Global middleware and DI**: middleware registered with `app.use()` can't inject providers; bind class middleware in `configure()` when it needs dependencies.
