---
id: spring-ioc-container
title: A junior asks why the team doesn't just write `new OrderService(new JdbcOrderRepository(dataSource))` in `main`. What does Spring's IoC container actually give you?
alsoAsked: What is the IoC container, and what is the difference between BeanFactory and ApplicationContext?
followUps:
  - q: Does the ApplicationContext create beans eagerly or lazily?
    a: >-
      Eagerly for singletons. `refresh()` creates every non-lazy singleton before the context is ready, so a missing
      bean or a bad property value fails at startup instead of on the first request. `@Lazy` on a bean, or
      `spring.main.lazy-initialization=true` in Boot, defers creation to first use: startup gets faster, but wiring
      errors move to run time. A bare `BeanFactory` only creates a bean when someone calls `getBean`.
  - q: Is it ever right to call `context.getBean(...)` from application code?
    a: >-
      Rarely. It is the service-locator pattern: the dependency disappears from the constructor, tests need a running
      context, and you lose the startup check. It is fine at the edges, such as a `main` method or a framework
      integration. When the bean you need is only known at run time, an injected `Map<String, T>` or `ObjectProvider<T>`
      is still cleaner than `getBean`.
  - q: What does "inversion of control" mean beyond dependency injection?
    a: >-
      The framework calls your code instead of your code calling the framework. Dependency injection is one form: the
      container hands you collaborators. Lifecycle callbacks, event listeners, and the `DispatcherServlet` calling your
      controller methods are others. You write the pieces and the framework decides when they run.
difficulty: easy
tags: [spring, architecture]
order: 1
answer: >-
  The container takes over creating and wiring objects. I declare my classes through component scanning or `@Bean`
  methods, each class states what it needs in its constructor, and the container builds the object graph in the right
  order, injects the dependencies, manages scope and lifecycle, and wraps beans in proxies to add transactions,
  security or caching without touching the class. Hand-written `new` in `main` can't do that, and it gives me no single
  place to swap an implementation per profile or per test. `BeanFactory` is the basic container interface: it creates
  beans on `getBean` and injects their dependencies. `ApplicationContext` extends it and is what real applications use:
  it creates singletons eagerly at startup so wiring errors fail fast, registers the post-processors that power
  `@Autowired`, `@PostConstruct` and proxies, and adds events, the `Environment` with profiles and properties,
  messages and resource loading. Spring Boot's `SpringApplication.run` creates the right `ApplicationContext` for you.
---

### Definition

| | `BeanFactory` | `ApplicationContext` |
| --- | --- | --- |
| Singletons created | On first `getBean` | Eagerly during `refresh()`, unless `@Lazy` |
| `BeanPostProcessor`s and `BeanFactoryPostProcessor`s (which power `@Autowired`, `@PostConstruct`, `${...}` placeholders, proxies) | Must be added by hand | Detected and registered automatically |
| Events | No | `ApplicationEventPublisher`, `@EventListener` |
| `Environment` (profiles, properties) | No | Yes |
| i18n messages, resource loading | No | `MessageSource`, `ResourceLoader` |
| Used by | Framework internals | Every application |

What `refresh()` does, in order:

1. Load bean definitions: component scanning, `@Configuration` classes, `@Bean` methods, imports and, in Boot, auto-configurations.
2. Run `BeanFactoryPostProcessor`s, which can still change definitions (for example resolving `${...}` placeholders).
3. Register `BeanPostProcessor`s.
4. Create every non-lazy singleton in dependency order: construct, inject, run init callbacks, wrap in proxies.
5. Publish `ContextRefreshedEvent`. Boot then calls `ApplicationRunner`/`CommandLineRunner` beans and publishes `ApplicationReadyEvent`.

### Example

Plain Spring, no Boot, to show what the container does on its own:

```java title="App.java"
@Configuration
@ComponentScan
public class App {

    @Bean
    DataSource dataSource() {
        return new DriverManagerDataSource("jdbc:postgresql://localhost/shop", "shop", "secret");
    }

    public static void main(String[] args) {
        try (var context = new AnnotationConfigApplicationContext(App.class)) {
            context.getBean(OrderService.class).place(new Order("A-1", 499));
        }
    }
}
```

```java title="OrderService.java"
@Service
public class OrderService {
    private final OrderRepository orders;

    public OrderService(OrderRepository orders) {
        this.orders = orders;
    }

    public void place(Order order) {
        orders.save(order);
    }
}
```

The container finds `OrderService` and a `JdbcOrderRepository` (annotated `@Repository`) by scanning, sees that the repository needs a `DataSource`, calls the `@Bean` method, and wires all three. A unit test skips the container entirely: `new OrderService(new InMemoryOrderRepository())`.

### Real-life scenario

A team turned on `spring.main.lazy-initialization=true` everywhere to cut startup from 40 to 15 seconds. In production, a bean with a misspelled property name was never touched at startup, so the deploy looked healthy and the first checkout request of the morning failed with a `BeanCreationException`. They kept lazy initialisation for local development only, so production went back to failing at deploy time, where the rollout would stop.

### Pitfalls

- Calling `getBean` throughout the code. Dependencies become invisible and tests need a context.
- Expecting injection or `@Transactional` on an object created with `new`. Only objects the container creates are managed.
- Global lazy initialisation in production. It hides wiring errors until the first request that needs the bean.
- Creating a second `ApplicationContext` by hand inside an application, for example in a static helper. You get duplicate singletons, such as two connection pools.
