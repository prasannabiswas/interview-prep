---
id: spring-boot-hikaricp-connection-pool
title: Under load your service logs `Connection is not available, request timed out after 30000ms` and p99 latency jumps to 30 seconds. How do you diagnose and tune HikariCP, and would virtual threads help?
alsoAsked: How do you size a HikariCP connection pool, and what does pool exhaustion look like?
followUps:
  - q: How many connections should the pool have?
    a: >-
      Size it from what the database can run in parallel, not from the request rate. Hikari's guidance is roughly
      `(database cores × 2) + effective disks`, so a 4-core PostgreSQL often peaks around 10 active connections. Then
      divide across instances: 20 pods with 10 connections each is 200, more than many databases allow, and a rolling
      deploy briefly adds more pods. Little's law gives a sanity check: needed connections ≈ throughput × average hold
      time, so 500 queries per second at 20 ms each needs about 10.
  - q: What does `leak-detection-threshold` do, and should it be on in production?
    a: >-
      If a connection isn't returned within the threshold (minimum 2 seconds), Hikari logs a warning with the stack trace
      of the code that borrowed it. It's cheap, so set it a little above your longest legitimate transaction, such as
      30 seconds, to catch real leaks and transactions that wrap remote calls. It only logs; it doesn't reclaim the
      connection.
  - q: What does `spring.datasource.connection-fetch=lazy` (Boot 4.1) change?
    a: >-
      It wraps the pooled `DataSource` in Spring's `LazyConnectionDataSourceProxy`, so a transaction only borrows a
      physical connection when its first SQL statement runs. That helps when transactional methods validate input or
      check a cache before touching the database. It doesn't help a transaction that queries first and then makes a
      slow remote call, because the connection is already held.
difficulty: medium
tags: [spring, databases, performance]
order: 10
answer: >-
  That message means every connection was busy for the whole `connectionTimeout`, 30 seconds by default, so requests
  queued and then failed. HikariCP's default pool is 10 connections, and the fix is rarely to make it huge: the database
  can only run so many queries in parallel, and the total across all pods must stay under its connection limit. First I
  find out why connections are held so long, such as slow queries, missing indexes, a transaction that wraps a remote
  HTTP call, or a leak. Hikari's metrics show which it is: `hikaricp.connections.active` stuck at the maximum with
  `pending` climbing means exhaustion, and `hikaricp.connections.usage` shows how long each borrow lasts. Leak detection
  logs the stack trace of a connection held too long. I lower `connection-timeout` to a few seconds so requests fail
  fast, set `max-lifetime` below any database or proxy idle cutoff, and keep the pool a fixed size. Virtual threads add
  no connections: they let thousands of requests wait on the same 10, so exhaustion arrives sooner unless concurrency
  is limited too.
---

### Definition

| Setting (`spring.datasource.hikari.*`) | Default | Guidance |
| --- | --- | --- |
| `maximum-pool-size` | 10 | Size from database capacity; check pods × size against the database limit |
| `minimum-idle` | Same as maximum | Leave it equal: a fixed pool avoids opening connections during spikes |
| `connection-timeout` | 30000 ms | Lower to 2000–5000 ms so callers fail fast |
| `max-lifetime` | 1800000 ms | A little below any database, firewall or proxy connection cutoff |
| `idle-timeout` | 600000 ms | Only applies when `minimum-idle` < maximum |
| `leak-detection-threshold` | 0 (off) | Above your longest legitimate transaction |

| Symptom | Usual cause |
| --- | --- |
| `Connection is not available, request timed out after …ms`, active = max, pending > 0 | Pool exhausted |
| Active connections at max while database CPU is low | Connections held while not querying: remote calls in transactions, leaks |
| `too many connections` from the database during deploys | Pods × pool size, plus surge pods, exceeds `max_connections` |
| Random "connection closed" errors after idle periods | `max-lifetime` longer than a proxy or firewall timeout |

### Example

```yaml title="application.yml"
spring:
  datasource:
    url: jdbc:postgresql://db:5432/shop
    hikari:
      pool-name: shop-db
      maximum-pool-size: 15
      connection-timeout: 3000
      max-lifetime: 1500000
      leak-detection-threshold: 30000
```

The Hikari properties bind straight to `HikariConfig` setters that take milliseconds, so write `3000`, not `3s`.

The classic cause of exhaustion is a remote call inside a transaction:

```java title="CheckoutService.java (holds a connection during the payment call)"
@Transactional
public Receipt checkout(Cart cart) {
    var order = orders.save(Order.pendingFrom(cart));
    var payment = paymentClient.charge(order.getTotal());
    order.markPaid(payment.id());
    return Receipt.of(order);
}
```

```java title="CheckoutService.java (fixed)"
public Receipt checkout(Cart cart) {
    OrderRef order = orderWriter.createPending(cart);
    PaymentResult payment = paymentClient.charge(order.total());
    return orderWriter.markPaid(order.id(), payment.id());
}
```

`createPending` and `markPaid` are short `@Transactional` methods on `OrderWriter`, so no connection is held while the payment provider thinks.

### Real-life scenario

A checkout service ran 20 pods with 10 connections each. One evening the payment provider slowed from 300 ms to 6 seconds, and because the charge ran inside `@Transactional`, each checkout held a connection for 6 seconds. Active connections pinned at 10 per pod, pending requests climbed into the hundreds, and every endpoint, including product reads that had nothing to do with payments, timed out after 30 seconds. The team moved the call out of the transaction, cut `connection-timeout` to 3 seconds, turned on leak detection, and added a concurrency limit on the payment client. The next provider slowdown only affected checkout.

### Pitfalls

- Raising the pool to 100 per pod. The database thrashes on context switches and locks, and queries get slower for everyone.
- Leaving `connection-timeout` at 30 seconds. Waiting requests pile up and hold threads and memory long after the client gave up.
- Forgetting rolling-deploy surge. Old and new pods both hold full pools for a while.
- Treating virtual threads as a cure. The database is still the bottleneck; limit concurrency in front of it.
- Letting open-in-view run lazy queries while responses are serialised. Each one borrows a connection outside any transaction; turn it off and fetch inside the service.
