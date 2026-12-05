---
id: nestjs-testing
title: How do you unit test a service with mocked dependencies, and e2e test a controller with its real guards and pipes?
followUps:
  - q: Why do e2e tests sometimes accept a body that production rejects?
    a: >-
      `app.useGlobalPipes(...)` in `main.ts` isn't part of `AppModule`, so a test app built from the module doesn't have
      it unless you repeat it. Register global pipes, guards and filters as `APP_PIPE`, `APP_GUARD` and `APP_FILTER`
      providers, or share one `configureApp(app)` function between `main.ts` and the tests.
  - q: How do you get a request-scoped or transient provider in a test?
    a: >-
      `moduleRef.get()` throws for scoped providers. Use `await moduleRef.resolve(Token)`, which creates an instance in
      its own DI sub-tree; two calls return different instances unless you pass the same `contextId`.
  - q: Is Jest still the default test runner?
    a: >-
      In NestJS 11 the CLI scaffolds Jest. The NestJS 12 docs say newly generated projects use Vitest by default. The
      Nest testing APIs (`Test.createTestingModule`, overrides, `resolve`) are the same; mostly `jest.fn()` becomes
      `vi.fn()`.
difficulty: medium
tags: [testing]
order: 17
answer: >-
  For a unit test I build a small module with `Test.createTestingModule()`, listing the real class under test and mocks
  for its dependencies through `{ provide: Token, useValue: mock }`, then `compile()` and get the service with
  `moduleRef.get()`. For an e2e test I import the real `AppModule`, override only the edges such as the payment gateway,
  email or SMS with `overrideProvider(...).useValue(...)`, call `createNestApplication()`, apply the same global setup
  as `main.ts`, `await app.init()`, and send requests with Supertest through `request(app.getHttpServer())`. When a
  test isn't about auth, `overrideGuard()` swaps the guard out. I always `await app.close()` in `afterAll` so
  connections don't leak between test files.
---

### Unit test: one real class, everything else mocked

```ts title="orders/orders.service.spec.ts"
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PaymentGateway } from '../payments/payment-gateway';
import { Order } from './order.entity';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  let service: OrdersService;
  const gateway = { charge: jest.fn() };
  const repo = { save: jest.fn(), findOneBy: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PaymentGateway, useValue: gateway },
        { provide: getRepositoryToken(Order), useValue: repo },
      ],
    }).compile();

    service = moduleRef.get(OrdersService);
  });

  it('does not mark the order paid when the charge fails', async () => {
    repo.findOneBy.mockResolvedValue({ id: 'o1', amount: 49900, status: 'pending' });
    gateway.charge.mockRejectedValue(new Error('card declined'));

    await expect(service.pay('o1')).rejects.toThrow('card declined');
    expect(repo.save).not.toHaveBeenCalled();
  });
});
```

`getRepositoryToken(Order)` is the token behind `@InjectRepository(Order)`, so the service receives the mock without any database.

### E2E test: the real app over HTTP

```ts title="test/orders.e2e-spec.ts"
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PaymentGateway } from '../src/payments/payment-gateway';

describe('POST /orders', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue({ charge: jest.fn().mockResolvedValue('pay_123') })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();

    token = await app.get(JwtService).signAsync({ sub: 'user-1', roles: ['buyer'] });
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 without a token, even for an invalid body', () => {
    return request(app.getHttpServer()).post('/orders').send({ foo: 'bar' }).expect(401);
  });

  it('rejects unknown fields with 400', () => {
    return request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: 'p1', quantity: 1, discount: 100 })
      .expect(400);
  });
});
```

The first test also checks the lifecycle: guards run before pipes, so a missing token wins over a bad body.

### Override options

| Method | Replaces |
| --- | --- |
| `overrideProvider(T).useValue / useClass / useFactory` | Any provider, including repositories and clients |
| `overrideGuard`, `overrideInterceptor`, `overridePipe`, `overrideFilter` | Enhancers bound with `@UseGuards()` and friends |
| `overrideModule(M).useModule(Fake)` | A whole imported module |
| `useMocker(factory)` | Auto-mocks every dependency you didn't list |

A global guard registered as `{ provide: APP_GUARD, useClass: JwtAuthGuard }` can't be targeted by `overrideGuard`; the docs suggest `useExisting: JwtAuthGuard` plus `JwtAuthGuard` in `providers`, then `overrideProvider(JwtAuthGuard)`.

### Pitfalls

- **Testing the mock**: assert on behaviour (what was saved, what was thrown), not on every call to every mock.
- **Shared state between tests**: reset mocks in `beforeEach` and use a fresh database schema or transactions for e2e.
- **Open handles**: forgetting `app.close()` leaves database and Redis connections open and Jest hangs.
- **Mocking the ORM in e2e**: e2e tests are where real SQL bugs show up; prefer a disposable database (for example Testcontainers).
