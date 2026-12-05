---
id: nestjs-circular-dependencies
title: Startup fails with a circular dependency between `UsersModule` and `AuthModule`. Would you reach for `forwardRef`, or fix it another way?
followUps:
  - q: How can barrel files create a cycle that isn't in your design?
    a: >-
      `import { UsersService } from '../users'` loads an `index.ts` that may import the module currently being
      evaluated, so a class is still `undefined` when its decorator metadata is read. The Nest docs recommend not using
      barrel files for module and provider classes.
  - q: What does `forwardRef` actually do?
    a: >-
      It wraps the reference in a function so the class is read later, after both files have finished loading, instead
      of when the decorator runs. Nest then creates the pair in an indeterminate order, so neither constructor should
      call the other; do that work in `onModuleInit` or later.
  - q: Is there extra risk when a request-scoped provider is part of the cycle?
    a: >-
      Yes. The docs warn that circular dependencies involving `Scope.REQUEST` providers can leave dependencies
      `undefined`, so break those cycles instead of patching them.
difficulty: medium
tags: [architecture]
order: 15
answer: >-
  Nest can't build A when A needs B and B needs A, so it reports the cycle, often as "the module at index [1] is
  undefined", which barrel `index.ts` imports can also cause. `forwardRef(() => X)` on both sides, in module `imports`
  and in `@Inject()` for providers, lets Nest resolve them lazily, but creation order becomes indeterminate and the
  cycle usually means a responsibility is in the wrong place. I prefer to extract the shared part into a third module,
  or invert one direction with events, so `UsersService` emits `user.created` instead of calling `AuthService`. I keep
  `forwardRef` for a genuine two-way relationship I can't remove yet.
---

### What the error looks like

Nest reports something like `Nest cannot create the UsersModule instance. The module at index [1] of the UsersModule "imports" array is undefined`, listing a circular dependency as a likely cause. For providers, it's `Nest can't resolve dependencies of the AuthService (?)`, with `undefined` at that index.

### The quick fix with `forwardRef`

```ts title="users/users.module.ts"
import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersService } from './users.service';

@Module({
  imports: [forwardRef(() => AuthModule)],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

```ts title="users/users.service.ts"
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class UsersService {
  constructor(
    @Inject(forwardRef(() => AuthService))
    private readonly auth: AuthService,
  ) {}
}
```

`AuthModule` and `AuthService` need the mirror-image `forwardRef` on their side as well.

### Better fixes

| Approach | When it fits |
| --- | --- |
| Extract a third module | Both sides need the same helper, such as password hashing or a `UserLookup` |
| Events instead of calls | One side only needs to react, such as sending a welcome email after sign-up |
| Merge the modules | They change together and the split was artificial |
| `ModuleRef.get()` at call time | A rare lookup where a lazy dependency is acceptable |

### Breaking the cycle with events

```ts title="users/users.service.ts"
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly repo: UsersRepository,
    private readonly events: EventEmitter2,
  ) {}

  async register(email: string) {
    const user = await this.repo.insert({ email });
    this.events.emit('user.created', { userId: user.id, email });
    return user;
  }
}
```

```ts title="auth/auth.listener.ts"
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { AuthService } from './auth.service';

@Injectable()
export class AuthListener {
  constructor(private readonly auth: AuthService) {}

  @OnEvent('user.created')
  async handleUserCreated(event: { userId: string; email: string }) {
    await this.auth.createCredentials(event.userId, event.email);
  }
}
```

`UsersModule` no longer imports `AuthModule`; only the auth side knows about users. This needs `EventEmitterModule.forRoot()` in the root module.

### Pitfalls

- **Logic in constructors**: with `forwardRef`, the other instance may not be ready when your constructor runs.
- **Barrel files**: import classes from their own files in module and provider code.
- **Hidden cycles in types**: a type-only import never creates a runtime cycle, but a value import of a class does.
- **In-process events are not durable**: `EventEmitter2` events are lost on a crash; use a queue or outbox if the reaction must happen.
