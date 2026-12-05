---
id: nestjs-exception-filters
title: How would you give every error in the API the same JSON shape, including unexpected ones, without a try/catch in every controller?
followUps:
  - q: Should services throw `HttpException`?
    a: >-
      It's common and pragmatic, but it ties domain code to HTTP, and the same service called from a queue worker or
      microservice then throws an HTTP error. A cleaner option is domain errors such as `OrderNotFoundError`, mapped to
      HTTP status codes in a filter, or to `RpcException` on microservice transports.
  - q: If a controller-level filter catches an exception, does the global filter also see it?
    a: >-
      No. Filters are checked route first, then controller, then global, and an exception never passes from one filter
      to the next. To reuse Nest's default handling inside your own filter, extend `BaseExceptionFilter` and call
      `super.catch(exception, host)`.
  - q: Does an error caught in a try/catch in the service still reach the filter?
    a: >-
      Only if you rethrow it. Filters run for uncaught exceptions; an error that is caught and swallowed never reaches
      them, which is how failures quietly turn into 200 responses.
difficulty: medium
tags: [architecture, monitoring]
order: 10
answer: >-
  I throw `HttpException` subclasses such as `NotFoundException` or `ConflictException`, or map domain errors to them,
  and let filters build the response. Nest's built-in filter already handles `HttpException` and turns anything
  unrecognised into a 500 with `Internal server error`. For one consistent shape I add a global catch-all filter with an
  empty `@Catch()`, registered as `APP_FILTER` so it can inject dependencies. It uses the status and message of
  `HttpException`s, logs unknown errors with their stack and request ID, and returns a generic 500 so internals don't
  leak. Replying through `HttpAdapterHost` keeps it working on both Express and Fastify.
---

### Definition

An **exception filter** catches exceptions that nothing else handled and writes the response. `@Catch(SomeError)` limits it to that type; an empty `@Catch()` catches everything.

### Throwing the right exception

```ts title="users/users.service.ts"
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { isUniqueViolation } from '../database/errors';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly repo: UsersRepository) {}

  async findOne(id: string) {
    const user = await this.repo.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async create(email: string) {
    try {
      return await this.repo.insert({ email });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictException('Email is already registered', { cause: err });
      }
      throw err;
    }
  }
}
```

`cause` is kept for logging but not sent to the client. `UsersRepository` stands in for your data layer, and `isUniqueViolation` checks for a unique-constraint error, such as Prisma's `P2002` code or Postgres's `23505`.

### A catch-all filter

```ts title="common/filters/all-exceptions.filter.ts"
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const ctx = host.switchToHttp();
    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const response = isHttp ? exception.getResponse() : 'Internal server error';
    const message = typeof response === 'string' ? response : (response as { message?: unknown }).message;

    if (!isHttp) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    httpAdapter.reply(
      ctx.getResponse(),
      {
        statusCode: status,
        message,
        path: httpAdapter.getRequestUrl(ctx.getRequest()),
        timestamp: new Date().toISOString(),
      },
      status,
    );
  }
}
```

```ts title="app.module.ts"
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

@Module({
  providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
```

### `useGlobalFilters` vs `APP_FILTER`

| | `app.useGlobalFilters(new F())` | `{ provide: APP_FILTER, useClass: F }` |
| --- | --- | --- |
| Dependency injection | No, created outside any module | Yes |
| Part of the module graph (e2e tests get it) | No | Yes |
| Gateways and hybrid apps | Not set up for them | Applies |

### Pitfalls

- **Leaking internals**: never return `exception.message` of unknown errors; it can contain SQL or file paths.
- **Order with specific filters**: when combining a catch-all with type-specific filters, the docs say to declare the catch-all first.
- **Platform lock-in**: `response.json()` is Express-only; `httpAdapter.reply()` works on both platforms.
- **Validation messages**: `ValidationPipe` errors arrive as `BadRequestException` with `message` as an array; keep that shape for clients.
