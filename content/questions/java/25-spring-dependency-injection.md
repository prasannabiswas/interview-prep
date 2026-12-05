---
id: java-spring-dependency-injection
title: Why do most Spring teams insist on constructor injection, and when do you reach for `@Bean` instead of `@Component`?
followUps:
  - q: You inject a prototype-scoped bean into a singleton, and it behaves like a singleton. Why?
    a: >-
      Injection happens once, when the singleton is created, so it receives one prototype instance and keeps it
      forever. To get a fresh instance each time, inject `ObjectProvider<T>` and call `getObject()`, use a `@Lookup`
      method, or make the prototype a scoped proxy.
  - q: Two beans implement `PaymentGateway` and startup fails with "expected single matching bean but found 2". How do you fix it?
    a: >-
      Mark the usual one `@Primary`, or name the one you want with `@Qualifier("razorpay")` at the injection point. If
      the caller should choose at run time, inject `List<PaymentGateway>` or `Map<String, PaymentGateway>`, keyed by
      bean name, and pick from it.
  - q: Are singleton beans thread-safe?
    a: >-
      Not automatically. Singleton only means one instance per container, and every request thread uses that same
      instance at the same time. Keep service beans stateless, with only final dependencies as fields, and keep
      per-request data in local variables or request-scoped beans.
difficulty: medium
tags: [spring, architecture]
order: 25
answer: >-
  With constructor injection the dependencies are explicit and `final`, the object can never exist half-wired, a
  missing bean fails at startup, and a unit test can simply call `new OrderService(repository, gateway)` with mocks and
  no Spring, while field injection hides dependencies and needs reflection to test. A class with a single constructor
  needs no `@Autowired`. I put `@Component`, or `@Service`, `@Repository` or `@Controller`, on my own classes so
  component scanning finds them, and use `@Bean` methods in a `@Configuration` class for objects I cannot annotate,
  like third-party clients, or when creating the bean needs logic. Beans are singletons by default; prototype, request
  and session scopes exist for the stateful cases.
---

### Definition

Spring's IoC container creates objects (beans), works out what each one needs, and passes the dependencies in. Your classes ask for collaborators instead of constructing them, so they can be swapped or mocked.

| Injection style | Pros | Cons |
| --- | --- | --- |
| Constructor | Immutable, explicit, testable without Spring, fails fast | A long parameter list, which is really a sign the class does too much |
| Setter | Good for optional dependencies | The object can be used before it is fully wired |
| Field (`@Autowired` on a field) | Short | Hidden dependencies, no `final`, needs Spring or reflection in tests |

| | `@Component` | `@Bean` |
| --- | --- | --- |
| Placed on | Your class | A method in a `@Configuration` class |
| Discovered by | Component scanning | The container calling the method |
| Works for third-party classes | No, you cannot annotate them | Yes |
| Construction logic | The constructor only | Any code: builders, conditions, configuration values |

`@Service` and `@Controller` are `@Component` with a clearer name. `@Repository` also translates persistence exceptions into Spring's `DataAccessException` hierarchy.

| Scope | Instances |
| --- | --- |
| `singleton` (default) | One per container |
| `prototype` | A new one each time it is injected or requested |
| `request` | One per HTTP request |
| `session` | One per HTTP session |
| `application` | One per `ServletContext` |

### Example

```java title="OrderService.java"
@Service
public class OrderService {
    private final OrderRepository orders;
    private final PaymentGateway gateway;

    public OrderService(OrderRepository orders, PaymentGateway gateway) {
        this.orders = orders;
        this.gateway = gateway;
    }

    public Order place(Order order) {
        gateway.authorize(order.total());
        return orders.save(order);
    }
}
```

```java title="ClientConfig.java"
@Configuration
public class ClientConfig {

    @Bean
    RestClient paymentsClient(RestClient.Builder builder, @Value("${payments.base-url}") String baseUrl) {
        return builder.baseUrl(baseUrl).build();
    }
}
```

`RestClient` is a Spring class you cannot annotate, and it needs a base URL from configuration, so it is created in a `@Bean` method. Spring Boot provides the `RestClient.Builder`.

### Real-life scenario

A service used field injection everywhere. Unit tests needed `@SpringBootTest` just to fill the fields, so the suite took minutes. After moving to constructor injection, most tests became plain JUnit tests with Mockito mocks passed to the constructor, and two classes with nine dependencies stood out and were split.

### Pitfalls

- Circular dependencies. Spring Boot 2.6+ refuses them by default, and with constructor injection they cannot be resolved at all, which is a design smell worth fixing rather than working around.
- Storing request data in fields of a singleton bean. Concurrent requests overwrite each other.
- Calling a `@Bean` method directly from another `@Bean` method in a class with `proxyBeanMethods = false`. You get a new object instead of the managed singleton.
