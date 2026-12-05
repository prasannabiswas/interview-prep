---
id: nestjs-modules
title: "`UsersService` is in `UsersModule`'s providers, yet `OrdersModule` can't inject it. Why, and when is `@Global()` the right fix?"
followUps:
  - q: What happens if you add `UsersService` to `OrdersModule`'s providers instead of importing the module?
    a: >-
      It may work, but Nest creates a second `UsersService` instance owned by `OrdersModule`, and every dependency of
      `UsersService` must now also be resolvable there. Any in-memory state, such as a cache, is split between two
      instances.
  - q: Can a module export something it imported?
    a: >-
      Yes, a module can re-export imported modules. A `CoreModule` that imports and re-exports `DatabaseModule` and
      `LoggerModule` lets feature modules import one module instead of several.
  - q: "Is `ConfigModule.forRoot({ isGlobal: true })` the same as `@Global()`?"
    a: >-
      In effect, yes. The dynamic module it returns sets `global: true`, so `ConfigService` is visible everywhere after
      it is imported once in the root module.
difficulty: easy
tags: [architecture]
order: 3
answer: >-
  Providers are private to the module that declares them. For `OrdersModule` to inject `UsersService`, `UsersModule`
  must list it in `exports` and `OrdersModule` must list `UsersModule` in `imports`. Registering `UsersService` again in
  `OrdersModule`'s providers seems to work, but it creates a second instance. `@Global()` makes a module's exports
  available everywhere without importing it, so I keep it for real cross-cutting infrastructure such as config, logging
  or the database connection. Making feature modules global hides their dependencies and makes them harder to test in
  isolation.
---

### Definition

A **module** is a class decorated with `@Module()` that groups related controllers and providers. Every Nest app has a root module (usually `AppModule`), and the module graph tells Nest which providers each module can see.

| Property | Meaning |
| --- | --- |
| `providers` | Providers created by the Nest injector, visible inside this module |
| `controllers` | Controllers this module defines |
| `imports` | Modules whose **exported** providers this module needs |
| `exports` | The subset of this module's providers (or imported modules) that importers can use |

### Example

```ts title="users/users.module.ts"
import { Module } from '@nestjs/common';
import { UsersService } from './users.service';

@Module({
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

```ts title="orders/orders.module.ts"
import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [UsersModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
```

Modules are singletons, so `UsersModule` imported by ten modules still has one `UsersService`.

### Global modules

```ts title="logger/logger.module.ts"
import { Global, Module } from '@nestjs/common';
import { AppLogger } from './app-logger';

@Global()
@Module({
  providers: [AppLogger],
  exports: [AppLogger],
})
export class LoggerModule {}
```

Import a global module once (usually in `AppModule`). Its exports are then injectable anywhere. The Nest docs warn that making everything global is not a good design practice.

### Pitfalls

- **Duplicate providers**: listing the same service in two modules' `providers` gives two instances.
- **Forgotten `exports`**: importing the module is not enough if the provider is not exported.
- **Global by default**: it hides which modules depend on what, which makes refactors and isolated tests harder.
