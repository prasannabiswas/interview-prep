---
id: spring-circular-dependencies
title: After upgrading an old service, startup fails with "The dependencies of some of the beans in the application context form a cycle". Why does Spring Boot refuse, and how do you fix it properly?
alsoAsked: How does Spring handle circular dependencies, and how do you break them?
followUps:
  - q: How did Spring resolve field-injection cycles back when they were allowed?
    a: >-
      With early references. After instantiating bean A, but before injecting its fields, Spring registers a factory
      that can hand out A early. When B is created and asks for A, it gets that early reference, and the auto-proxy
      creator can wrap it in its proxy at that point if needed. Constructor cycles can never work this way, because
      neither object can be constructed before the other exists, so they fail with `BeanCurrentlyInCreationException`.
  - q: What does `@Lazy` on a constructor parameter actually inject?
    a: >-
      A lazy-resolution proxy of the parameter's type. The real bean is looked up the first time a method is called on
      the proxy, which breaks the cycle at construction time. It hides the cycle rather than removing it, any lookup
      failure moves to that first call, and CGLIB cannot proxy a `final` class, so it suits a temporary fix better than
      a design.
  - q: What does "Bean 'a' has been injected into other beans in its raw version as part of a circular reference, but has eventually been wrapped" mean?
    a: >-
      Bean B received A's early, unproxied reference to break a cycle, and then a post-processor that does not create
      early proxies, typically the one behind `@Async`, wrapped A afterwards. B would call A without the async proxy,
      so Spring fails instead of running inconsistently. It typically shows up only after the cycle was allowed and
      someone added `@Async` to a bean in it, and the fix is removing the cycle.
difficulty: medium
tags: [spring, architecture]
order: 7
answer: >-
  Since Spring Boot 2.6, `spring.main.allow-circular-references` defaults to `false`, so even field and setter cycles
  that Spring used to resolve through early references now fail at startup. Constructor cycles never worked, because
  neither bean can be built first. Boot forbids cycles because they let a bean see a half-initialised collaborator, make
  behaviour depend on creation order, interact badly with proxies, and nearly always mean two classes share a
  responsibility. I fix the design rather than the symptom: extract the shared logic into a third bean that both use,
  merge the two if they are really one service, or turn one direction into an event, so A publishes `OrderPlaced` and B
  listens. If I need a stopgap, `@Lazy` on one constructor parameter or an `ObjectProvider` breaks the cycle at
  construction time. Setting `allow-circular-references=true` is the last resort, because it only hides the problem.
---

### Definition

A circular dependency is any cycle in the bean graph: A needs B and B needs A, or a longer loop such as A → B → C → A, including cycles through `@Bean` method parameters.

| Fix | Use when | Cost |
| --- | --- | --- |
| Extract a third bean | Both sides use the same piece of logic | A new class, but a clearer design |
| Merge the beans | They are really one responsibility | A bigger class |
| Application event | One direction is "something happened, react to it" | Indirect flow; see the events question |
| `@Lazy` parameter or `ObjectProvider<T>` | Stopgap during an upgrade | The cycle is still there; errors move to first use |
| `spring.main.allow-circular-references=true` | Last resort for legacy code | Hides every cycle, current and future |

### Example

```java title="Cycle (fails at startup)"
@Service
class OrderService {
    private final CustomerService customers;

    OrderService(CustomerService customers) {
        this.customers = customers;
    }

    void place(Order order) {
        customers.recordPurchase(order.customerId(), order.total());
    }

    List<Order> ordersFor(String customerId) { /* query */ }
}

@Service
class CustomerService {
    private final OrderService orders;

    CustomerService(OrderService orders) {
        this.orders = orders;
    }

    void recordPurchase(String customerId, Money total) { /* update spend */ }

    LoyaltyTier tierFor(String customerId) {
        return LoyaltyTier.from(orders.ordersFor(customerId));
    }
}
```

```java title="OrderService.java (event instead of a call back)"
@Service
class OrderService {
    private final OrderRepository orders;
    private final ApplicationEventPublisher events;

    OrderService(OrderRepository orders, ApplicationEventPublisher events) {
        this.orders = orders;
        this.events = events;
    }

    @Transactional
    public void place(Order order) {
        orders.save(order);
        events.publishEvent(new OrderPlaced(order.customerId(), order.total()));
    }

    public List<Order> ordersFor(String customerId) {
        return orders.findByCustomerId(customerId);
    }
}
```

```java title="CustomerService.java"
@Service
class CustomerService {
    private final OrderService orders;

    CustomerService(OrderService orders) {
        this.orders = orders;
    }

    @EventListener
    void on(OrderPlaced event) {
        recordPurchase(event.customerId(), event.total());
    }

    void recordPurchase(String customerId, Money total) { /* update spend */ }

    LoyaltyTier tierFor(String customerId) {
        return LoyaltyTier.from(orders.ordersFor(customerId));
    }
}
```

The dependency now points one way: `CustomerService` → `OrderService`. `OrderService` no longer knows customers exist.

### Real-life scenario

A Boot 2.5 service with field injection had a three-bean cycle that had worked for years. The upgrade failed at startup, and the team set `allow-circular-references=true` to ship on time. Months later a developer added `@Async` to one bean in the cycle and startup failed again with the "injected in its raw version" error. They then did the real fix, moving the shared pricing logic into its own bean, and removed the property.

### Pitfalls

- Leaving `allow-circular-references=true` in place permanently. New cycles creep in unnoticed.
- Sprinkling `@Lazy` until startup passes. The cycle remains and failures appear on the first request instead.
- Switching from constructor to field injection only so a cycle can be resolved. You lose `final` fields and testability to keep a design smell.
