---
id: nestjs-interceptors
title: Write an interceptor that logs each request's latency and wraps every response in `{ data }`. Why is the API built on RxJS?
followUps:
  - q: Why does the wrapping interceptor have no effect on one route?
    a: >-
      That handler probably injects `@Res()` and sends the response itself, which bypasses Nest's response handling, so
      interceptors never see a return value; the docs note the same for `CacheInterceptor`. Use
      `@Res({ passthrough: true })` when you only need to set headers or cookies.
  - q: In what order do several interceptors run?
    a: >-
      Their before-logic runs global, then controller, then route. The after-logic unwinds in reverse, route then
      controller then global, because each interceptor wraps the next like layers of an onion.
  - q: Does a `timeout(5000)` interceptor cancel the slow database query?
    a: >-
      No. It unsubscribes and lets you map the `TimeoutError` to `RequestTimeoutException`, so the client gets a 408,
      but a Promise-based query or HTTP call keeps running. Set timeouts on the database driver or HTTP client too, or
      pass an `AbortSignal` where the library supports it.
difficulty: medium
tags: [async, monitoring]
order: 18
answer: >-
  An interceptor implements `intercept(context, next)`. Code before `next.handle()` runs before the handler, and
  `next.handle()` returns an Observable of the handler's result, so RxJS operators on it run afterwards: `tap` to log
  latency, `map` to wrap the response, `catchError` to translate errors and `timeout` to cap slow handlers. If the
  interceptor returns its own Observable without calling `next.handle()`, the handler never runs, which is how caching
  short-circuits. RxJS fits because a handler can return a plain value, a Promise or a stream (server-sent events,
  microservice replies), and an Observable represents all three with one set of composable operators.
---

### Latency logging

```ts title="common/interceptors/logging.interceptor.ts"
import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const { method, url } = context.switchToHttp().getRequest<Request>();
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    const started = performance.now();
    const elapsed = () => `${Math.round(performance.now() - started)}ms`;

    return next.handle().pipe(
      tap({
        next: () => this.logger.log(`${method} ${url} ${handler} ${elapsed()}`),
        error: () => this.logger.warn(`${method} ${url} ${handler} failed after ${elapsed()}`),
      }),
    );
  }
}
```

Unlike middleware, the interceptor knows which controller method handled the request.

### Response wrapping

```ts title="common/interceptors/wrap-response.interceptor.ts"
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';

export interface Envelope<T> {
  data: T;
}

@Injectable()
export class WrapResponseInterceptor<T> implements NestInterceptor<T, Envelope<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<Envelope<T>> {
    return next.handle().pipe(map((data) => ({ data })));
  }
}
```

### Binding

```ts title="app.module.ts"
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { WrapResponseInterceptor } from './common/interceptors/wrap-response.interceptor';

@Module({
  providers: [
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: WrapResponseInterceptor },
  ],
})
export class AppModule {}
```

`APP_INTERCEPTOR` providers can inject dependencies; `app.useGlobalInterceptors(new X())` can't, because it's created outside any module.

### Common interceptors

| Interceptor | Operator | Purpose |
| --- | --- | --- |
| Logging, metrics | `tap` | Duration, status, handler name |
| Response envelope | `map` | `{ data, meta }` shape |
| Error translation | `catchError` | Map a library error to an `HttpException` |
| Timeout | `timeout` + `catchError` | 408 after N ms |
| Cache | Return `of(cached)` | Skip the handler on a hit (`CacheInterceptor`) |
| Serialization | `map` | `ClassSerializerInterceptor` applies `@Exclude()` and `@Expose()` |

### Pitfalls

- **Assuming HTTP**: `switchToHttp()` is wrong for GraphQL, WebSockets or RPC; check `context.getType()` first.
- **Wrapping everything**: streaming endpoints and file downloads shouldn't be wrapped; skip them with metadata read through `Reflector`.
- **Heavy work in `map`**: serialising huge responses in an interceptor blocks the event loop for every request.
