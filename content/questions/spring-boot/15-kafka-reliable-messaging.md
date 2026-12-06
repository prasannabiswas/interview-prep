---
id: spring-boot-kafka-reliable-messaging
title: Your order service saves an order and then publishes `OrderPlaced` to Kafka. Now and then the event is lost, and sometimes billing processes it twice. How do you make this reliable with Spring Boot and Spring Kafka?
alsoAsked: How do you handle retries, dead-letter topics, idempotent consumers and the transactional outbox with Spring Kafka?
followUps:
  - q: Don't Kafka transactions give exactly-once and make the outbox unnecessary?
    a: >-
      Only inside Kafka. Setting `spring.kafka.producer.transaction-id-prefix` makes Boot configure a
      `KafkaTransactionManager`, so consumed offsets and produced records commit together, and `read_committed`
      consumers skip aborted records. That makes consume-transform-produce atomic, but it doesn't include your database:
      a database commit and a Kafka commit are still two resources with no shared transaction. Producer idempotence,
      the default in current Kafka clients, only removes duplicates caused by the producer's own retries.
  - q: Blocking retries with `DefaultErrorHandler`, or non-blocking retries with `@RetryableTopic`?
    a: >-
      `DefaultErrorHandler` retries in place, so ordering is kept but the whole partition waits during the back-off;
      keep it to a few short attempts for transient errors. `@RetryableTopic` sends the failed record to delayed retry
      topics and moves on, so the partition keeps flowing but retried records lose their order. In Spring Kafka 4 the
      back-off is set with `backOff = @BackOff(...)`, because Spring Retry was replaced by Spring Framework's retry
      support.
  - q: How do you make a consumer idempotent?
    a: >-
      Give every event a stable id when it's created, for example the outbox row id. In the listener's database
      transaction, insert that id into a `processed_event` table with a primary key; if the insert hits a duplicate,
      skip the event, otherwise apply the side effect and commit. Naturally idempotent writes are even better, such as an
      upsert or `update … set status = 'PAID' where status = 'PENDING'`. An in-memory set doesn't work: it's lost on
      restart and not shared between instances.
difficulty: hard
tags: [spring, messaging, architecture, senior]
order: 15
answer: >-
  There are two problems. On the producer side, "commit to the database, then call `kafkaTemplate.send()`" is a dual
  write: if the pod dies between the commit and the send, the event is lost, and if you send first and the commit
  fails, consumers see an order that doesn't exist. The transactional outbox fixes this: in the same database
  transaction as the order, insert an `outbox` row, and let a relay, either a poller or Debezium change data capture,
  publish those rows and mark them sent. That gives at-least-once delivery, so nothing is lost. On the consumer side
  Kafka is at-least-once too: a consumer that processes a record and dies before committing the offset gets the record
  redelivered to another member of the group. So consumers must be idempotent, which I do by recording each event id
  with a unique constraint in the same transaction as the side effect. For failures, a `DefaultErrorHandler` bean with a
  short back-off and a `DeadLetterPublishingRecoverer` sends a poison message to a dead-letter topic instead of blocking
  the partition, and Boot attaches it to the listener container factory. Ordering only holds within a partition, so I
  key messages by order id.
---

### Definition

| Problem | Cause | Fix |
| --- | --- | --- |
| Lost events | Database commit and Kafka send are not atomic | Transactional outbox plus a relay |
| Duplicate processing | At-least-once delivery: crash before the offset commit, rebalances, relay resends | Idempotent consumers |
| One bad record blocks a partition | The listener throws on every attempt | `DefaultErrorHandler` with back-off and a dead-letter topic |
| Events for one order processed out of order | Different keys land on different partitions | Use the aggregate id as the message key |
| Extra consumers sit idle | Group members > partitions | Partitions ≥ total listener concurrency |

Defaults worth knowing: without a custom handler, `DefaultErrorHandler` tries a record 10 times with no delay and then logs it. `DeadLetterPublishingRecoverer` publishes to `<topic>-dlt` on the same partition, so the dead-letter topic needs at least as many partitions. `DeserializationException`, `MessageConversionException`, `ClassCastException` and a few others are not retried.

### Example

```kotlin title="build.gradle.kts (excerpt)"
implementation("org.springframework.boot:spring-boot-starter-kafka")
```

Boot 4 adds this starter; in Boot 3 you added `spring-kafka` directly.

```java title="OrderService.java"
@Transactional
public long placeOrder(PlaceOrder command) {
    var order = orders.save(Order.place(command));
    var event = new OrderPlaced(UUID.randomUUID(), order.getId(), order.getTotal());
    outbox.save(new OutboxEvent(event.eventId(), "orders", order.getId().toString(), json.writeValueAsString(event)));
    return order.getId();
}
```

```java title="OutboxRelay.java"
@Component
class OutboxRelay {

    private final OutboxRepository outbox;
    private final KafkaTemplate<String, String> kafka;

    OutboxRelay(OutboxRepository outbox, KafkaTemplate<String, String> kafka) {
        this.outbox = outbox;
        this.kafka = kafka;
    }

    @Scheduled(fixedDelay = 500)
    @Transactional
    void publishPending() {
        for (OutboxEvent event : outbox.findTop100ByPublishedAtIsNullOrderByCreatedAtAsc()) {
            kafka.send(event.getTopic(), event.getMessageKey(), event.getPayload()).join();
            event.markPublished();
        }
    }
}
```

If the send fails, the transaction rolls back and the rows are retried. If the send succeeds and the commit fails, the event goes out twice, which is why consumers must be idempotent.

```java title="KafkaErrorHandlingConfig.java"
@Configuration
class KafkaErrorHandlingConfig {

    @Bean
    DefaultErrorHandler kafkaErrorHandler(KafkaOperations<String, String> template) {
        var handler = new DefaultErrorHandler(new DeadLetterPublishingRecoverer(template), new FixedBackOff(1000L, 3L));
        handler.addNotRetryableExceptions(JacksonException.class);
        return handler;
    }
}
```

```java title="BillingListener.java"
@Component
class BillingListener {

    private final JsonMapper json;
    private final BillingService billing;

    BillingListener(JsonMapper json, BillingService billing) {
        this.json = json;
        this.billing = billing;
    }

    @KafkaListener(topics = "orders", groupId = "billing")
    void onOrderPlaced(ConsumerRecord<String, String> record) {
        billing.invoiceOnce(json.readValue(record.value(), OrderPlaced.class));
    }
}
```

```java title="BillingService.java"
@Transactional
public void invoiceOnce(OrderPlaced event) {
    int inserted = jdbc.sql("insert into processed_event (event_id) values (:id) on conflict do nothing")
            .param("id", event.eventId())
            .update();
    if (inserted == 0) {
        return;
    }
    invoices.save(Invoice.forOrder(event.orderId(), event.total()));
}
```

Boot's Kafka defaults are `String` serializers and deserializers, and Boot 4 auto-configures a Jackson 3 `JsonMapper`, so the payload is plain JSON parsed in the listener. A malformed payload throws a Jackson 3 `JacksonException`, which goes straight to the dead-letter topic instead of being retried.

### Real-life scenario

A shop lost about one order event in a thousand. Every loss lined up with a deploy: Kubernetes sent `SIGTERM` after the order transaction committed but before `kafkaTemplate.send()` finished, so billing never heard about the order. The team added an outbox table and a relay. Losses stopped, but during a broker failover the relay resent a batch and two customers got duplicate invoices. A `processed_event` table with a primary key on the event id made invoicing idempotent, and a nightly reconciliation query compares orders with invoices as a safety net.

### Pitfalls

- Calling `kafkaTemplate.send()` inside `@Transactional` and assuming it's part of the database transaction. It isn't.
- Running the outbox relay on every pod without coordination. Use `select … for update skip locked`, a scheduler lock, or change data capture.
- Using a random key or no key. Events for the same order land on different partitions and arrive out of order.
- Retrying forever in place. One poison message stops the whole partition; send it to a dead-letter topic and alert on that topic.
- Setting listener concurrency above the partition count. The extra consumers get no partitions and sit idle.
