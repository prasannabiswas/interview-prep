---
id: nestjs-dependency-injection
title: How does Nest know what to pass into a constructor, and what is "Nest can't resolve dependencies of OrdersService (?)" really telling you?
followUps:
  - q: Why can't you inject something typed as an interface?
    a: >-
      Interfaces and type aliases are erased at compile time, so the emitted metadata only says `Object` and Nest has
      no token to look up. Register the implementation under a symbol or string token and inject it with
      `@Inject(TOKEN)`, or use an abstract class, which exists at runtime and can be the token itself.
  - q: A teammate changed an import to `import type` and the app no longer boots. Why?
    a: >-
      A type-only import is erased, so TypeScript cannot reference the class in `design:paramtypes` and emits `Object`
      instead. Nest then can't find a provider for that parameter. Classes used for injection, and DTOs used by
      `ValidationPipe`, need normal value imports.
  - q: Can you get a provider without constructor injection?
    a: >-
      Yes. `ModuleRef.get()` or `await moduleRef.resolve()` look a provider up at run time, which helps with dynamic
      lookups or breaking a cycle. Property injection with `@Inject()` also exists, but constructor injection keeps
      dependencies explicit and easy to replace in tests.
difficulty: medium
tags: [architecture, typescript]
order: 2
answer: >-
  Nest's IoC container creates and wires every provider for me. With `emitDecoratorMetadata` on, TypeScript records
  the constructor parameter types of each decorated class, and Nest reads that `design:paramtypes` metadata to find a
  provider registered under each type, because a class is its own injection token. At startup it builds the dependency
  graph, creates each singleton once and injects the same instance everywhere. The "can't resolve dependencies" error
  means one token isn't visible in that module: the provider isn't in `providers`, its module isn't imported or doesn't
  export it, or the parameter is an interface or type-only import that disappeared at compile time. The `?` marks the
  position of the missing parameter.
---

### Definition

**Dependency injection** means a class receives its dependencies instead of creating them. Nest's **IoC (inversion of control) container** does the creating: you declare providers in modules, and Nest decides when to instantiate them and what to pass in.

### How it works

1. `@Injectable()` (or `@Controller()`) makes TypeScript emit `design:paramtypes` metadata for the constructor.
2. At bootstrap, `NestFactory.create()` scans the module tree and registers each module's providers under their tokens.
3. Nest resolves the graph, instantiates providers in dependency order and caches them. The default scope is singleton.

```json title="tsconfig.json (relevant options)"
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  }
}
```

```ts title="orders/orders.service.ts"
import { Injectable } from '@nestjs/common';
import { PaymentsService } from '../payments/payments.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class OrdersService {
  constructor(
    private readonly users: UsersService,
    private readonly payments: PaymentsService,
  ) {}
}
```

Writing `providers: [OrdersService]` is shorthand for `{ provide: OrdersService, useClass: OrdersService }`: the class is both the token and the implementation.

### Reading the error

A message like `Nest can't resolve dependencies of the OrdersService (UsersService, ?). Please make sure that the argument PaymentsService at index [1] is available in the OrdersModule module.` means index 1 has no provider in `OrdersModule`'s scope.

| Cause | Fix |
| --- | --- |
| Provider never registered | Add it to some module's `providers` |
| Registered in another module but not exported | Add it to that module's `exports` |
| Exporting module not imported | Add the module to `OrdersModule`'s `imports` |
| Parameter typed as an interface | Use `@Inject(TOKEN)` or an abstract class token |
| `import type` on the class | Use a normal import |
| Circular import, so the class is `undefined` | Break the cycle or use `forwardRef` |

### Why it matters

- **Testability**: a test registers `{ provide: PaymentsService, useValue: mock }` and nothing else changes.
- **Single instances**: a connection pool or cache is created once and shared.
- **Swappable implementations**: the token stays the same while the implementation changes per environment.
