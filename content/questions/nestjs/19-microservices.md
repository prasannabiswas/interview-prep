---
id: nestjs-microservices
title: In `@nestjs/microservices`, when do you use `@MessagePattern` versus `@EventPattern`, and how do you choose a transport?
followUps:
  - q: What happens to an event emitted over the Redis transport while the consumer is down?
    a: >-
      It's lost. The Redis transport uses pub/sub, which doesn't store messages for subscribers that aren't connected.
      If losing events is unacceptable, use RabbitMQ with durable queues and acknowledgements, Kafka, or an outbox table
      that is retried until delivery.
  - q: How do you run an HTTP API and a microservice listener in the same process?
    a: >-
      Build a hybrid app: `app.connectMicroservice<MicroserviceOptions>({ transport: Transport.RMQ, options })`, then
      `await app.startAllMicroservices()` before `app.listen()`. Pass `{ inheritAppConfig: true }` as the second argument
      if global pipes, guards and filters set with `useGlobal*` should apply to the microservice as well.
  - q: How should a microservice handler report errors?
    a: >-
      Throw `RpcException` from `@nestjs/microservices`; the caller's Observable errors with its payload. Any other
      error, including an `HttpException`, reaches the caller as a generic `Internal server error`, so give
      `ValidationPipe` an `exceptionFactory` that returns an `RpcException` on microservice handlers.
difficulty: hard
tags: [architecture, networking, async]
order: 19
answer: >-
  `@MessagePattern` is request-response: the caller uses `client.send(pattern, data)`, which returns a cold Observable,
  so nothing is sent until you subscribe (for example with `firstValueFrom`), and the handler's return value goes back
  to the caller. `@EventPattern` is fire-and-forget: the caller uses `client.emit()`, no reply is expected, and several
  handlers can react to the same event. The transport (`Transport.TCP`, `REDIS`, `NATS`, `MQTT`, `RMQ`, `KAFKA` or
  `GRPC`) is configuration, while the handlers stay the same. I pick TCP for simple internal calls, NATS or Redis for
  lightweight messaging, RabbitMQ when I need durable queues and acks, Kafka for high-throughput replayable event
  streams, and gRPC for typed, contract-first RPC between services.
---

### The two styles

| | `@MessagePattern` | `@EventPattern` |
| --- | --- | --- |
| Client call | `client.send(pattern, data)` | `client.emit(pattern, data)` |
| Reply | The handler's return value | None |
| Observable from the client | Cold: nothing happens until subscribed | Hot: dispatched whether or not you subscribe |
| Handlers per pattern | One | Several, all triggered |
| Use for | Queries that need an answer | Notifications: "order placed", "user created" |

### The consumer

```ts title="inventory/main.ts"
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { InventoryModule } from './inventory.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(InventoryModule, {
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
      queue: 'inventory',
      queueOptions: { durable: true },
    },
  });
  await app.listen();
}
bootstrap();
```

```ts title="inventory/inventory.controller.ts"
import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { InventoryService } from './inventory.service';

@Controller()
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @MessagePattern({ cmd: 'stock.check' })
  checkStock(@Payload() data: { productId: string }): Promise<number> {
    return this.inventory.available(data.productId);
  }

  @EventPattern('order.placed')
  async onOrderPlaced(@Payload() event: { orderId: string; items: { productId: string; quantity: number }[] }) {
    await this.inventory.reserve(event.orderId, event.items);
  }
}
```

### The producer

```ts title="orders/orders.module.ts (imports)"
ClientsModule.register([
  {
    name: 'INVENTORY',
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
      queue: 'inventory',
      queueOptions: { durable: true },
    },
  },
]),
```

```ts title="orders/inventory.client.ts"
import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

@Injectable()
export class InventoryClient {
  constructor(@Inject('INVENTORY') private readonly client: ClientProxy) {}

  available(productId: string): Promise<number> {
    return firstValueFrom(this.client.send<number>({ cmd: 'stock.check' }, { productId }).pipe(timeout(3000)));
  }

  orderPlaced(orderId: string, items: { productId: string; quantity: number }[]): void {
    this.client.emit('order.placed', { orderId, items });
  }
}
```

Without `timeout`, a `send` to a consumer that never replies waits forever.

### Choosing a transport

| Transport | Delivery model | Good for |
| --- | --- | --- |
| TCP | Direct connection, no broker | Simple internal request-response |
| Redis | Pub/sub, no persistence | Lightweight fan-out where a lost message is acceptable |
| NATS | Lightweight broker, queue groups | Low-latency messaging between many services |
| RabbitMQ (`RMQ`) | Durable queues, acknowledgements | Work queues, retries, at-least-once processing |
| Kafka | Partitioned, replayable log | Event streaming, high throughput, consumers that rebuild state |
| gRPC | HTTP/2 with protobuf contracts | Typed, versioned service-to-service APIs |
| MQTT | Lightweight pub/sub | IoT devices |

### Pitfalls

- **Distributed transactions**: an event can't roll back the caller's database write; use an outbox or a saga with compensating actions.
- **Idempotency**: brokers redeliver, so event handlers must tolerate the same message twice (dedupe on an event ID).
- **Chatty request-response**: a chain of `send` calls adds latency and couples availability; prefer events where no answer is needed.
