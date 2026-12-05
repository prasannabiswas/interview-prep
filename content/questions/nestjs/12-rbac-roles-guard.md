---
id: nestjs-rbac-roles-guard
title: Your `RolesGuard` reads `request.user`, but it's always undefined. Where in the lifecycle is the problem, and how should RBAC be wired?
followUps:
  - q: Why use `getAllAndOverride` rather than `get`?
    a: >-
      `get(Roles, context.getHandler())` reads only the method. `getAllAndOverride(Roles, [handler, class])` returns the
      first value it finds, so a method-level `@Roles()` overrides the controller's. `getAllAndMerge` combines both
      instead, which suits additive permissions.
  - q: How do you give handlers the current user without `@Req()`?
    a: >-
      Write a param decorator with `createParamDecorator((_data, ctx) => ctx.switchToHttp().getRequest().user)` and use
      it as `@CurrentUser() user: JwtPayload`. Handlers stay free of framework request objects and are easier to unit
      test.
  - q: When are roles not enough?
    a: >-
      When access depends on the resource, such as "sellers can edit only their own listings". A guard runs before the
      entity is loaded, so check ownership in the service or use a policy library such as CASL, which the Nest docs show
      with a `PoliciesGuard` and `@CheckPolicies()` handlers.
difficulty: hard
tags: [auth, security, senior]
order: 12
answer: >-
  `request.user` only exists if authentication ran before the roles check, so I look at order first. Global guards run
  before controller and route guards, so a global `RolesGuard` runs before a controller-level
  `@UseGuards(JwtAuthGuard)`; and if authentication was written as an interceptor, it runs after every guard. Other
  causes are a route marked `@Public()`, so the auth guard returned early, or a GraphQL resolver, where
  `switchToHttp().getRequest()` is the wrong object. The fix is to authenticate in a guard that is guaranteed to run
  first: both registered globally with auth first, or `@UseGuards(JwtAuthGuard, RolesGuard)`. Then `RolesGuard` reads
  the required roles with `Reflector.getAllAndOverride` on the handler and class and compares them with
  `request.user.roles`.
---

### Common causes

| Symptom | Cause | Fix |
| --- | --- | --- |
| Undefined on every route | Global `RolesGuard`, auth guard bound on controllers | Make auth global too, registered before roles |
| Undefined on every route | Auth implemented as an interceptor | Move it into a guard |
| Undefined on some routes | Route is `@Public()` but also has `@Roles()` | Treat a missing user as 401, or don't mix the two |
| Undefined in GraphQL | `switchToHttp()` used in a resolver | `GqlExecutionContext.create(context).getContext().req` |
| Undefined on Fastify | Middleware set `req.user` on the raw Node request | Authenticate in a guard, not middleware |

### The decorator

```ts title="auth/roles.decorator.ts"
import { Reflector } from '@nestjs/core';

export type Role = 'admin' | 'seller' | 'buyer';

export const Roles = Reflector.createDecorator<Role[]>();
```

The older equivalent is `export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles)`, read with the `ROLES_KEY` string. `Reflector.createDecorator` gives you the key and the type in one place.

### The guard

```ts title="auth/roles.guard.ts"
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { JwtPayload } from './jwt-payload';
import { Roles } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride(Roles, [context.getHandler(), context.getClass()]);
    if (!required?.length) return true;

    const { user } = context.switchToHttp().getRequest<Request & { user?: JwtPayload }>();
    if (!user) throw new UnauthorizedException();

    return required.some((role) => user.roles.includes(role));
  }
}
```

Returning `false` makes Nest throw `ForbiddenException` (403). Throwing `UnauthorizedException` for a missing user surfaces the ordering bug as a 401 instead of a confusing 403.

### Wiring the order

```ts title="auth/auth.module.ts (providers)"
providers: [
  { provide: APP_GUARD, useClass: JwtAuthGuard },
  { provide: APP_GUARD, useClass: RolesGuard },
],
```

Keep both global guards in the same module, auth first. If you bind them per controller instead, `@UseGuards(JwtAuthGuard, RolesGuard)` runs them in the listed order.

```ts title="listings/listings.controller.ts"
import { Controller, Delete, Param, ParseUUIDPipe } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/jwt-payload';
import { Roles } from '../auth/roles.decorator';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Delete(':id')
  @Roles(['admin', 'seller'])
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload) {
    return this.listings.remove(id, user);
  }
}
```

`listings.remove` still checks that a seller owns the listing; the guard only answers "may this role call this endpoint at all".

### Pitfalls

- **Trusting the client**: roles come from the verified token or the database, never from a request header or body.
- **Stale roles**: roles inside a JWT stay until it expires; keep tokens short or re-check sensitive roles.
- **Deny by default**: an endpoint with no `@Roles()` is allowed by this guard, so authentication must still be global.
