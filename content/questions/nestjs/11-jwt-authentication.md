---
id: nestjs-jwt-authentication
title: Walk me through protecting a NestJS API with JWTs. Where does Passport fit in, and how do you keep some routes public?
followUps:
  - q: How do you handle refresh tokens?
    a: >-
      Issue a short-lived access token (minutes) and a longer-lived refresh token that is stored hashed on the server,
      and sent as an `httpOnly`, `Secure`, `SameSite` cookie on the web. A refresh endpoint verifies and rotates it,
      invalidating the old one; if an old refresh token is ever reused, treat it as theft and revoke the whole session.
  - q: You remove a user's admin role but they can still call admin endpoints. Why?
    a: >-
      Their JWT still carries the old roles and stays valid until it expires; changing the database doesn't change
      tokens already issued. Keep access tokens short-lived, and for changes that must apply instantly, have the guard
      check a token version or session record in Redis or the database.
  - q: Can a Passport strategy inject a request-scoped provider?
    a: >-
      It shouldn't. Strategies are registered with Passport once at startup, and the docs list them among providers
      that must not depend on request-scoped providers. Read per-request data from the request itself or from
      `AsyncLocalStorage`.
difficulty: medium
tags: [auth, security]
order: 11
answer: >-
  On login I check the credentials (the password hashed with bcrypt or argon2) and sign a short-lived access token with
  `JwtService.signAsync({ sub: user.id, roles })`. A guard protects routes: it reads the `Authorization: Bearer` header,
  verifies the token with `jwtService.verifyAsync`, puts the payload on `request.user`, and throws
  `UnauthorizedException` otherwise. Passport is optional: with `@nestjs/passport` you write a `JwtStrategy` whose
  `validate(payload)` return value becomes `request.user`, and protect routes with `AuthGuard('jwt')`. It pays off when
  you need several strategies, such as local, JWT and Google OAuth. I register the guard globally with `APP_GUARD` so
  everything is protected by default, and mark exceptions with a `@Public()` decorator that the guard reads through
  `Reflector`.
---

### The flow

1. `POST /auth/login` validates credentials and returns `{ accessToken }` (plus a refresh token).
2. The client sends `Authorization: Bearer <token>` on later requests.
3. A global guard verifies the token and attaches the payload to `request.user`.
4. Routes marked `@Public()` skip the check.

### Module setup

```ts title="auth/auth.module.ts"
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AuthModule {}
```

### The guard, without Passport

```ts title="auth/public.decorator.ts"
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
```

```ts title="auth/jwt-auth.guard.ts"
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { JwtPayload } from './jwt-payload';
import { IS_PUBLIC_KEY } from './public.decorator';

type AuthedRequest = Request & { user?: JwtPayload };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) throw new UnauthorizedException();

    try {
      request.user = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }
}
```

`JwtPayload` is a plain interface such as `{ sub: string; roles: Role[] }`, so a type-only import is fine here. `Reflector` and `JwtService` are classes Nest injects, so they need normal imports.

### The Passport version

```ts title="auth/jwt.strategy.ts"
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { JwtPayload } from './jwt-payload';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  validate(payload: JwtPayload) {
    return { id: payload.sub, roles: payload.roles };
  }
}
```

Routes then use a guard that extends `AuthGuard('jwt')`; to support `@Public()`, override its `canActivate` to check the metadata first and otherwise return `super.canActivate(context)`.

| | Plain guard with `@nestjs/jwt` | `@nestjs/passport` |
| --- | --- | --- |
| Dependencies | One package | Passport plus one package per strategy |
| Several login methods (local, OAuth, API keys) | Write each yourself | Ready-made strategies |
| Control and readability | Everything visible in one guard | Some behaviour hidden in Passport |

### Pitfalls

- **Secrets in code**: load `JWT_SECRET` from validated config, never a constant committed to the repo.
- **Long-lived access tokens**: they can't be revoked; keep them short and rotate refresh tokens.
- **Leaking why login failed**: return the same 401 for "no such user" and "wrong password".
- **Guard order**: a global roles guard must run after authentication, or `request.user` is undefined.
