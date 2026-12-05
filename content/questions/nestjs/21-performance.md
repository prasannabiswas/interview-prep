---
id: nestjs-performance
title: A NestJS API slows down under load. Which framework-level levers would you check, and in what order?
followUps:
  - q: What do you give up by switching to the Fastify adapter?
    a: >-
      Express-specific middleware and code that uses Express APIs through `@Res()` may stop working, because middleware
      receives raw Node `req` and `res` and you use Fastify plugins such as `@fastify/helmet` instead. Fastify also
      listens on `127.0.0.1` by default, so in a container call `app.listen(port, '0.0.0.0')`.
  - q: What are the traps with `CacheInterceptor`?
    a: >-
      It caches only GET routes, keys by URL by default (so per-user responses can leak between users unless you
      override `trackBy()` or skip authenticated routes), and doesn't work on handlers that use `@Res()`. In NestJS 11
      the TTL is in milliseconds and stores are Keyv-based, such as `@keyv/redis`.
  - q: Would you use Node's `cluster` module or PM2 inside a Kubernetes pod?
    a: >-
      Usually not. The orchestrator already runs and restarts replicas, so one Node process per container keeps memory
      limits, metrics and graceful shutdown simple. Scale with more replicas and an autoscaler instead.
difficulty: hard
tags: [performance, caching, senior]
order: 21
answer: >-
  I measure first: traces or a profiler show whether time goes to the database, external calls or CPU, and most slow
  Nest APIs are slow queries, not slow framework code. Then the Nest-specific checks: accidental request-scoped
  providers, which rebuild part of the graph on every request; CPU-heavy work on hot paths, such as synchronous bcrypt
  or heavy serialisation; caching repeated reads with `CacheModule` and Redis; and the Fastify adapter if raw HTTP
  throughput really matters. Beyond one process, I run stateless replicas behind a load balancer, size database pools
  for the replica count, and move slow work to queues such as BullMQ.
---

### Checklist

| Lever | Helps when | Watch out for |
| --- | --- | --- |
| Fix queries (indexes, N+1, pagination) | DB time dominates traces | Usually the biggest win |
| Remove unneeded `Scope.REQUEST` | Many providers re-created per request | Use `AsyncLocalStorage` for per-request data |
| Cache reads | Same data read far more than written | Invalidation and per-user keys |
| Move work to queues | Emails, PDFs, image processing in the request | Idempotent jobs, retries |
| Fastify adapter | Framework overhead is visible in profiles | Express middleware compatibility |
| Offload CPU work | Hashing, compression, big transforms | Worker threads or a separate service |
| Horizontal scaling | One instance is saturated | Stateless app; sessions and cache in Redis |

### Fastify adapter

```ts title="main.ts"
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter());
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();
```

The Nest docs describe Fastify as almost two times faster than Express in benchmarks, but that gain only shows when the framework itself is the bottleneck.

### Cache-aside with Redis

```ts title="app.module.ts (imports)"
CacheModule.registerAsync({
  isGlobal: true,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    stores: [new KeyvRedis(config.getOrThrow<string>('REDIS_URL'))],
    ttl: 60_000,
  }),
}),
```

```ts title="products/products.service.ts"
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Product } from './product.entity';
import { ProductsRepository } from './products.repository';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    private readonly products: ProductsRepository,
  ) {}

  async findOne(id: string): Promise<Product> {
    const key = `product:${id}`;
    const cached = await this.cache.get<Product>(key);
    if (cached) return cached;

    const product = await this.products.findById(id);
    if (!product) throw new NotFoundException();
    await this.cache.set(key, product, 60_000);
    return product;
  }

  async update(id: string, changes: Partial<Product>): Promise<Product> {
    const product = await this.products.update(id, changes);
    await this.cache.del(`product:${id}`);
    return product;
  }
}
```

`KeyvRedis` is the default export of `@keyv/redis`. TTLs are in milliseconds.

### Pitfalls

- **Optimising blind**: without traces, a Fastify switch can hide the real problem (a missing index).
- **Event-loop blocking**: one 200 ms synchronous task delays every request on that instance; watch event-loop lag.
- **Logging overhead**: synchronous, pretty-printed logs at high volume cost real CPU; use structured async loggers such as pino.
- **Connection pools**: more replicas multiply connections; the database limit becomes the ceiling.
