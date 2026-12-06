---
id: spring-application-events
title: An `@EventListener` sends the order confirmation email. Customers sometimes get emails for orders that were rolled back, and checkout slows down whenever the mail server is slow. How do you fix both?
alsoAsked: How do Spring application events work, and when do you use @TransactionalEventListener?
followUps:
  - q: An `AFTER_COMMIT` listener saves a row, but the row never appears. Why?
    a: >-
      When an `AFTER_COMMIT` listener runs, the transaction has committed but its resources can still be bound to the
      thread, so your repository call joins the finished transaction and its changes are never committed. Give the
      listener its own transaction with `@Transactional(propagation = REQUIRES_NEW)`. Since Spring 6.1 a transactional
      event listener may only carry `@Transactional` with `REQUIRES_NEW` or `NOT_SUPPORTED`; other settings are rejected
      as invalid.
  - q: The app crashes after the commit but before the async listener runs. What happens to the event?
    a: >-
      It is lost. Application events live only in memory. If the side effect must happen, use a transactional outbox:
      write the event to a table in the same transaction as the business data, and have a separate process publish it
      and mark it done. Spring Modulith's event publication registry does this for you, and its
      `@ApplicationModuleListener` combines `@Async`, a `REQUIRES_NEW` transaction and `@TransactionalEventListener`.
  - q: How do you test that a service publishes an event?
    a: >-
      In an integration test, annotate the class with `@RecordApplicationEvents` and inject `ApplicationEvents`, then
      assert with `events.stream(OrderPlaced.class)`. In a plain unit test, pass a mock `ApplicationEventPublisher` to
      the constructor and verify the `publishEvent` call.
difficulty: medium
tags: [spring, architecture, databases]
order: 11
answer: >-
  A plain `@EventListener` is synchronous: `publishEvent` calls it on the publisher's thread, inside the publisher's
  transaction, before that transaction commits. So the email goes out even if the order later rolls back, the slow mail
  server adds directly to checkout latency, and an exception in the listener can even roll back the order. I switch to
  `@TransactionalEventListener`, whose default phase is `AFTER_COMMIT`, so the email is only sent once the order is
  really committed, and add `@Async` so it runs on a task executor instead of the request thread. Other phases are
  `BEFORE_COMMIT`, `AFTER_ROLLBACK` and `AFTER_COMPLETION`. If there is no transaction, a transactional listener is not
  called at all unless `fallbackExecution = true`. Events are in-memory only, so if the email must survive a crash
  between the commit and the send, I'd use a transactional outbox instead.
---

### Definition

| | `@EventListener` | `@TransactionalEventListener` |
| --- | --- | --- |
| When it runs | Immediately, inside `publishEvent` | At a transaction phase, `AFTER_COMMIT` by default |
| Thread | The publisher's, unless `@Async` | The publisher's, unless `@Async` |
| Sees uncommitted data | Yes, it is inside the transaction | Not with `AFTER_COMMIT`: the data is committed |
| Exception | Propagates to the publisher and can roll back its transaction | With `AFTER_COMMIT`, the business data is already committed |
| No transaction active | Runs normally | Skipped unless `fallbackExecution = true` |

Events can be any object, and records are ideal because they are immutable. A listener can filter with `condition = "#event.total.amount > 1000"`, be sorted with `@Order`, and publish a follow-up event by returning it.

### Example

```java title="OrderPlaced.java"
public record OrderPlaced(long orderId, String email, Money total) {}
```

```java title="OrderService.java"
@Service
public class OrderService {
    private final OrderRepository orders;
    private final ApplicationEventPublisher events;

    public OrderService(OrderRepository orders, ApplicationEventPublisher events) {
        this.orders = orders;
        this.events = events;
    }

    @Transactional
    public Order place(Cart cart) {
        Order order = orders.save(Order.from(cart));
        events.publishEvent(new OrderPlaced(order.id(), cart.email(), order.total()));
        return order;
    }
}
```

```java title="OrderEmails.java"
@Component
class OrderEmails {
    private final MailClient mail;

    OrderEmails(MailClient mail) {
        this.mail = mail;
    }

    @Async
    @TransactionalEventListener
    void on(OrderPlaced event) {
        mail.sendConfirmation(event.email(), event.orderId());
    }
}
```

With `@EnableAsync` on a configuration class, the email is sent on the task executor after the commit. If `place()` rolls back, the listener never runs.

### Real-life scenario

A loyalty-points feature was added as a synchronous `@EventListener` on `OrderPlaced`. One evening the loyalty database went down, the listener threw, the exception propagated out of `publishEvent`, and every checkout rolled back: a nice-to-have feature took down ordering. Moving it to `@Async @TransactionalEventListener` with a `REQUIRES_NEW` transaction, plus a nightly reconciliation job for missed points, decoupled the two.

### Pitfalls

- Publishing from code that has no transaction. A `@TransactionalEventListener` then silently never runs.
- Mutable event objects shared with async listeners. Use records.
- Treating application events as reliable delivery. They disappear on a crash or restart.
- Forgetting that `@Async` listeners lose the transaction, the request context and the security context, and that their exceptions are only logged by default.
