---
id: nestjs-why-nestjs
title: Your team already has a working Express API. What would moving to NestJS actually buy you, and what would it cost?
followUps:
  - q: Does NestJS replace Express?
    a: >-
      No. Nest runs on an HTTP adapter: `@nestjs/platform-express` by default (Express 5 in NestJS 11) or
      `@nestjs/platform-fastify`. You can still reach the underlying instance with
      `app.getHttpAdapter().getInstance()`, and most Express middleware works through `app.use()`.
  - q: How would you migrate an existing Express app without a big-bang rewrite?
    a: >-
      Pass the existing Express instance to Nest with `NestFactory.create(AppModule, new ExpressAdapter(server))`, so
      old routes keep working while new endpoints are written as Nest controllers. Then move one feature at a time into
      a module, wrapping the existing service code as providers and adding DTOs and guards as you go.
  - q: Is NestJS only for REST APIs?
    a: >-
      No. The same modules and providers can back GraphQL resolvers, WebSocket gateways, microservices over TCP, Redis,
      NATS, Kafka or RabbitMQ, scheduled jobs, and standalone scripts started with
      `NestFactory.createApplicationContext()`.
difficulty: easy
tags: [architecture]
order: 1
answer: >-
  NestJS is a TypeScript framework that runs on top of Express (or Fastify) and adds an opinionated architecture:
  modules group a feature, controllers handle routing, and providers hold the business logic, all wired together by a
  dependency injection container. What you gain is consistency and testability: everyone puts auth in guards,
  validation in pipes and logic in services, and any dependency can be swapped for a mock in tests. The cost is a
  learning curve (decorators, DI, a little RxJS), more files for small services, and some startup overhead. For a
  growing API with several developers I would choose it; for a three-endpoint webhook receiver, plain Express or
  Fastify is enough.
---

### Definition

NestJS is a framework for building server-side Node.js applications in TypeScript. It does not replace Express: it sits on an HTTP platform (Express by default, Fastify optionally) and adds structure inspired by Angular, namely modules, dependency injection and decorators.

### The three building blocks

| Building block | Decorator | Responsibility |
| --- | --- | --- |
| Module | `@Module()` | Groups a feature's controllers and providers, and declares what it imports and exports |
| Controller | `@Controller()` | Maps routes to handler methods; stays thin, no business logic |
| Provider | `@Injectable()` | Services, repositories, factories and helpers, injected through constructors |

### Example

```ts title="users/users.module.ts"
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

```ts title="users/users.controller.ts"
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }
}
```

The controller never creates `UsersService` itself. Nest builds it once and injects it, so a test can hand in a fake instead.

### Plain Express vs NestJS

| Concern | Plain Express | NestJS |
| --- | --- | --- |
| Project structure | Whatever the team agrees on | Modules, controllers, providers |
| Wiring dependencies | Manual imports and singletons | DI container |
| Validation | Hand-written checks or per-route middleware | `ValidationPipe` with DTO classes |
| Auth | Middleware | Guards that can read route metadata |
| Testing | `jest.mock` on module paths | Swap providers in `Test.createTestingModule` |
| Other transports | Separate code | Same providers behind GraphQL, WebSockets, microservices |

### Trade-offs to mention

- **Learning curve**: decorators, DI scopes, the request lifecycle and RxJS in interceptors are new for many Express developers.
- **Legacy decorators**: Nest relies on TypeScript's `experimentalDecorators` and `emitDecoratorMetadata`, not the newer TC39 decorators.
- **Startup time**: scanning many modules adds cold-start time, which matters more on serverless than on long-running containers.
- **Boilerplate**: a tiny service gets a module, a controller and a service file where one Express file would do.
