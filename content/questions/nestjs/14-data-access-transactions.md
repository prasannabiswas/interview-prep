---
id: nestjs-data-access-transactions
title: With TypeORM or Prisma in Nest, how do you run one transaction across two services, and how do you find and fix an N+1 query?
followUps:
  - q: Why not just inject two repositories and call `save` on each?
    a: >-
      Each call takes its own connection from the pool and commits on its own, so the second write can fail after the
      first one is already committed. Only queries issued through the same `EntityManager`, `QueryRunner` or Prisma `tx`
      client are part of the transaction.
  - q: "Is `synchronize: true` in TypeORM ever acceptable?"
    a: >-
      Only for throwaway local prototypes. The Nest docs warn that it can lose production data; use migrations that are
      reviewed like code and run in the deploy pipeline.
  - q: How does DataLoader fix N+1 in a GraphQL resolver?
    a: >-
      It collects every key requested during one tick of the event loop and calls your batch function once with all of
      them, so one `WHERE id IN (...)` query replaces many. Create loaders per request, for example in the GraphQL
      context, so one user's cached results never leak into another's.
difficulty: hard
tags: [databases, performance, senior]
order: 14
answer: >-
  Data access sits behind providers: TypeORM repositories come from `TypeOrmModule.forFeature([Order])` and
  `@InjectRepository(Order)`, and Prisma is a `PrismaService` that extends `PrismaClient`. For one transaction across
  services, they must share one transactional handle: TypeORM's `dataSource.transaction(async (manager) => ...)` with
  the `EntityManager` passed down, or Prisma's `$transaction(async (tx) => ...)` with `tx` passed down;
  `@nestjs-cls/transactional` hides that plumbing with `AsyncLocalStorage`. An N+1 is one query for a list plus one
  per row, usually from a loop of lookups or lazy relations. I find it in query logs or APM traces and fix it with a
  join (`relations`, `include`), one `IN (...)` query, or DataLoader in GraphQL.
---

### Wiring repositories

```ts title="orders/orders.module.ts"
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryModule } from '../inventory/inventory.module';
import { Order } from './order.entity';
import { OrdersService } from './orders.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order]), InventoryModule],
  providers: [OrdersService],
})
export class OrdersModule {}
```

### One transaction, two services (TypeORM)

```ts title="orders/orders.service.ts"
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InventoryService } from '../inventory/inventory.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly inventory: InventoryService,
  ) {}

  placeOrder(buyerId: string, dto: CreateOrderDto): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      await this.inventory.reserve(manager, dto.items);
      return manager.getRepository(Order).save({ buyerId, status: 'pending' });
    });
  }
}
```

```ts title="inventory/inventory.service.ts"
import { ConflictException, Injectable } from '@nestjs/common';
import { EntityManager, MoreThanOrEqual } from 'typeorm';
import { Product } from './product.entity';

@Injectable()
export class InventoryService {
  async reserve(manager: EntityManager, items: { productId: string; quantity: number }[]): Promise<void> {
    for (const { productId, quantity } of items) {
      const result = await manager.decrement(
        Product,
        { id: productId, stock: MoreThanOrEqual(quantity) },
        'stock',
        quantity,
      );
      if (!result.affected) throw new ConflictException(`Product ${productId} is out of stock`);
    }
  }
}
```

If `reserve` throws, the callback rejects and TypeORM rolls back everything done through `manager`. The conditional decrement also prevents overselling under concurrency, because the check and the update are one statement.

With Prisma the shape is the same: `this.prisma.$transaction(async (tx) => { ... })`, passing `tx` to the other service instead of the global client.

### Spotting and fixing N+1

```ts title="orders/orders.service.ts (N+1)"
const orders = await this.orders.find({ where: { buyerId } });
for (const order of orders) {
  order.items = await this.items.findBy({ orderId: order.id });
}
```

Fifty orders means fifty-one queries. Fixes:

| Fix | TypeORM | Prisma |
| --- | --- | --- |
| Join in one query | `find({ relations: { items: true } })` | `findMany({ include: { items: true } })` |
| One batched query | `findBy({ orderId: In(ids) })`, then group in memory | `findMany({ where: { orderId: { in: ids } } })` |
| Per-request batching | DataLoader in GraphQL resolvers | DataLoader in GraphQL resolvers |

### Pitfalls

- **Holding transactions open**: never call an external API inside a transaction; it holds locks and a pooled connection.
- **Pool size vs replicas**: ten pods with a pool of 20 means 200 connections; check the database limit or use a pooler such as PgBouncer.
- **Unbounded lists**: paginate every list endpoint; joins on unpaginated data move the problem instead of fixing it.
- **Entities as responses**: returning ORM entities can leak columns like `passwordHash`; map to response DTOs or use `ClassSerializerInterceptor` with `@Exclude()`.
