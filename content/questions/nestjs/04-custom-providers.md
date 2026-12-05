---
id: nestjs-custom-providers
title: When would you reach for `useValue`, `useClass`, `useFactory` or `useExisting`, and why can't an interface be an injection token?
followUps:
  - q: How do you provide something that needs async setup, like a database connection?
    a: >-
      Return a Promise from `useFactory`. Nest awaits it before creating anything that depends on that token, so the
      app doesn't start until the connection is ready.
  - q: Why prefer a `Symbol` over a string token?
    a: >-
      Two libraries can both register `'CONNECTION'` and collide, while every symbol is unique. Define it once in a
      constants file, such as `export const REDIS = Symbol('REDIS')`, and import that same symbol wherever you provide or
      inject it.
  - q: How do you make a factory dependency optional?
    a: >-
      In `inject`, pass an object such as `{ token: 'MetricsClient', optional: true }` instead of the bare token. If
      nothing is registered for it, the factory receives `undefined` instead of failing at startup.
difficulty: medium
tags: [architecture, typescript]
order: 4
answer: >-
  `providers: [UsersService]` is shorthand for `{ provide: UsersService, useClass: UsersService }`. Custom providers
  change what a token resolves to: `useValue` for constants, config objects and test mocks; `useClass` to choose an
  implementation, for example a fake payment gateway outside production; `useFactory` when the value must be built,
  possibly asynchronously, from other providers listed in `inject`; and `useExisting` to alias one token to an existing
  provider, so both resolve to the same instance. Interfaces are erased at compile time, so there is nothing at runtime
  to key on. I use a symbol token with `@Inject(TOKEN)`, or an abstract class, which exists at runtime and can be both
  the contract and the token.
---

### Definition

A **provider** is anything Nest can inject, registered under a **token**. A class token is the default, but custom providers let you map any token (class, symbol or string) to a value, a class, a factory or another token.

| Provider | Resolves to | Typical use |
| --- | --- | --- |
| `useValue` | The exact value given | Constants, feature flags, mocks in tests |
| `useClass` | A new instance of the chosen class | Pick an implementation per environment |
| `useFactory` | Whatever the function returns (sync or Promise) | Clients built from config, async connections |
| `useExisting` | The same instance as another token | Aliases, backwards-compatible tokens |

### Example

```ts title="payments/payment-gateway.ts"
export abstract class PaymentGateway {
  abstract charge(amountInPaise: number, orderId: string): Promise<string>;
}
```

```ts title="payments/payments.constants.ts"
export const REDIS = Symbol('REDIS');
```

```ts title="payments/payments.module.ts"
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { FakeGateway } from './fake.gateway';
import { LiveGateway } from './live.gateway';
import { PaymentGateway } from './payment-gateway';
import { REDIS } from './payments.constants';

@Module({
  providers: [
    {
      provide: PaymentGateway,
      useClass: process.env.NODE_ENV === 'production' ? LiveGateway : FakeGateway,
    },
    {
      provide: REDIS,
      useFactory: (config: ConfigService) => new Redis(config.getOrThrow<string>('REDIS_URL')),
      inject: [ConfigService],
    },
    { provide: 'LEGACY_GATEWAY', useExisting: PaymentGateway },
    { provide: 'FEATURE_FLAGS', useValue: { newCheckout: true } },
  ],
  exports: [PaymentGateway, REDIS],
})
export class PaymentsModule {}
```

This assumes `ConfigModule` is global. Consumers inject the abstract class directly and the symbol with `@Inject()`:

```ts title="checkout/checkout.service.ts"
import { Inject, Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';
import { PaymentGateway } from '../payments/payment-gateway';
import { REDIS } from '../payments/payments.constants';

@Injectable()
export class CheckoutService {
  constructor(
    private readonly gateway: PaymentGateway,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}
}
```

### Pitfalls

- **Interface as a type, no token**: `constructor(private gateway: IPaymentGateway)` compiles but fails at startup.
- **Token not exported**: custom providers are private to their module like any other; export the token (or the provider object).
- **Factory order**: `inject` entries are passed to the factory in the same order, so a mismatch silently swaps arguments of the same type.
- **Tokens in module files**: keeping symbols in a separate `constants.ts` avoids circular imports between modules.
