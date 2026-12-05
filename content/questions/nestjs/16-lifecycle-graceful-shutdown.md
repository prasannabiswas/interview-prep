---
id: nestjs-lifecycle-graceful-shutdown
title: Every deploy, a few requests fail and some queue jobs are left half-done. How do Nest's lifecycle hooks and `enableShutdownHooks` fix that?
followUps:
  - q: In what order do modules run these hooks?
    a: >-
      Init hooks run module by module, starting with the most deeply imported (and global) modules and ending with the
      root module, each awaited before the next. Since NestJS 11, shutdown hooks run in the reverse order, so consumers
      shut down before the database module they depend on.
  - q: Why are shutdown hooks off by default?
    a: >-
      Signal listeners cost resources, and running several Nest apps in one process, as parallel e2e tests do, can
      trigger Node's too-many-listeners warning. Also note that `SIGTERM` never fires on Windows.
  - q: Do request-scoped providers get lifecycle hooks?
    a: >-
      No. They are created per request and are not tied to the application lifecycle, so put startup and cleanup logic
      in singleton providers.
difficulty: medium
tags: [architecture, async]
order: 16
answer: >-
  At startup Nest calls `onModuleInit` and then `onApplicationBootstrap`, and awaits them if they're async. On shutdown
  it calls `onModuleDestroy`, then `beforeApplicationShutdown(signal)`, closes connections, then
  `onApplicationShutdown(signal)`. Shutdown hooks only run on `app.close()`, or on signals such as `SIGTERM` if you
  call `app.enableShutdownHooks()`; without it, Kubernetes sends `SIGTERM` and Node exits immediately, mid-request and
  mid-job. With it, I stop taking new work in `onModuleDestroy` (pause queue workers, fail the readiness check), let
  in-flight work finish, and close database pools and Redis clients last. The pod's termination grace period has to be
  longer than that drain.
---

### The hooks

| Hook | When it runs | Typical use |
| --- | --- | --- |
| `onModuleInit()` | After the module's dependencies are resolved | Connect clients, warm caches |
| `onApplicationBootstrap()` | After all modules initialised, before listening | Start consumers and schedulers |
| `onModuleDestroy()` | After a shutdown signal or `app.close()` | Stop accepting new work |
| `beforeApplicationShutdown(signal)` | After every `onModuleDestroy()` has finished | Wait for in-flight jobs |
| `onApplicationShutdown(signal)` | After connections close, the last step | Close pools, flush logs and metrics |

### Enabling it

```ts title="main.ts"
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

### A worker that drains cleanly

```ts title="jobs/email.worker.ts"
import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown, OnModuleDestroy } from '@nestjs/common';
import { QueueClient } from './queue.client';

@Injectable()
export class EmailWorker implements OnApplicationBootstrap, OnModuleDestroy, OnApplicationShutdown {
  private readonly logger = new Logger(EmailWorker.name);

  constructor(private readonly queue: QueueClient) {}

  async onApplicationBootstrap() {
    await this.queue.startConsuming('emails');
  }

  async onModuleDestroy() {
    await this.queue.pause();
    await this.queue.waitForActiveJobs();
  }

  async onApplicationShutdown(signal?: string) {
    await this.queue.close();
    this.logger.log(`Email worker stopped (${signal ?? 'app.close'})`);
  }
}
```

`QueueClient` stands in for BullMQ, RabbitMQ or Kafka consumer code; the point is the order: stop, drain, then close.

### Kubernetes sequence

1. The pod is marked terminating and removed from Service endpoints, while `SIGTERM` is sent at about the same time.
2. Nest runs `onModuleDestroy`; the readiness probe should now fail so no new traffic arrives.
3. In-flight HTTP requests and jobs finish.
4. Connections close and `onApplicationShutdown` runs.
5. If this takes longer than `terminationGracePeriodSeconds` (30 by default), the pod gets `SIGKILL`.

Because removing endpoints and sending `SIGTERM` race each other, many teams add a short `preStop` sleep so the load balancer stops routing before the app starts closing.

### Pitfalls

- **Keep-alive sockets**: idle keep-alive connections can delay `server.close()`; `NestFactory.create(AppModule, { forceCloseConnections: true })` closes them on shutdown.
- **`app.close()` doesn't exit**: a stray `setInterval` keeps the process alive; clear timers in a hook.
- **Throwing in hooks**: an error in a shutdown hook can skip later cleanup; catch and log inside each hook.
- **Process managers**: make sure the container's PID 1 forwards `SIGTERM` to Node (run `node` directly or use an init such as `tini`).
