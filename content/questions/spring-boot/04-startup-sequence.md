---
id: spring-boot-startup-sequence
title: A cache-warming job runs at startup, yet Kubernetes sends traffic to the pod before it finishes. What does `SpringApplication.run` do, step by step, and where should that job live?
alsoAsked: What happens during Spring Boot startup, and what is the difference between ApplicationRunner and CommandLineRunner?
followUps:
  - q: What is the difference between `ApplicationRunner` and `CommandLineRunner`?
    a: >-
      Only the argument type. `CommandLineRunner.run(String... args)` gets the raw arguments, and
      `ApplicationRunner.run(ApplicationArguments args)` gets them parsed into option arguments (`--name=value`) and
      non-option arguments. Both run after the context refresh and before the app is ready, both are ordered with
      `@Order`, and an exception from either one fails startup and closes the context. That is right for a mandatory
      warm-up and wrong for an optional one, which should catch and log.
  - q: When would you turn on lazy initialization, and what does it cost?
    a: >-
      `spring.main.lazy-initialization=true` creates beans on first use, which shortens startup for local development,
      command-line tools or apps with many rarely used beans. The cost is a slower first request, configuration errors
      found at run time instead of at startup, and heap sizing that must still allow for every bean. Use `@Lazy(false)`
      to keep critical beans eager. For a production service it's usually better to fix the slow beans or use an AOT
      cache.
  - q: How do you find out which beans make startup slow?
    a: >-
      Give `SpringApplication` a `BufferingApplicationStartup` and expose the Actuator `startup` endpoint. It returns
      every startup step, such as `spring.beans.instantiate` for each bean, with its duration. For deeper profiling,
      `FlightRecorderApplicationStartup` records the same steps as JFR events next to GC and class-loading data. The
      usual culprits are Hibernate on a large schema, Flyway migrations, and remote calls made from constructors.
difficulty: easy
tags: [spring, performance]
order: 4
answer: >-
  `SpringApplication.run` first decides the application type (servlet, reactive or none) and loads listeners and
  initializers. It prepares the `Environment` with property sources, profiles and config files, then creates the
  application context and refreshes it. During refresh, bean definitions come from component scanning and
  auto-configuration, singletons are created and `@PostConstruct` methods run, and the embedded web server starts near
  the end. After refresh Boot publishes `ApplicationStartedEvent` and sets liveness to `CORRECT`, then calls every
  `ApplicationRunner` and `CommandLineRunner` in `@Order` order. Only after the runners return does it publish
  `ApplicationReadyEvent` and switch readiness to `ACCEPTING_TRAFFIC`. So a warm-up that must finish before traffic
  belongs in an `ApplicationRunner`, and the Kubernetes readiness probe must call `/actuator/health/readiness`. A TCP
  probe passes as soon as the port opens, and an `@Async` warm-up lets readiness flip before the work is done.
---

### Definition

| Step | Event or callback | What is true at this point |
| --- | --- | --- |
| 1 | `ApplicationStartingEvent` | Only listeners and initializers are registered |
| 2 | `ApplicationEnvironmentPreparedEvent` | Environment and profiles known, no context yet |
| 3 | `ApplicationContextInitializedEvent` | Context created and initializers called, no bean definitions loaded |
| 4 | `ApplicationPreparedEvent` | Bean definitions loaded, refresh about to start |
| 5 | Context refresh | Singletons created, `@PostConstruct` runs, web server started |
| 6 | `ApplicationStartedEvent`, then liveness `CORRECT` | Context refreshed, runners not yet called |
| 7 | `ApplicationRunner` and `CommandLineRunner` beans | Readiness still `REFUSING_TRAFFIC` |
| 8 | `ApplicationReadyEvent`, then readiness `ACCEPTING_TRAFFIC` | Ready for traffic |
| On error | `ApplicationFailedEvent` | Failure analyzers print a readable report and the context closes |

### Example

```java title="CatalogCacheWarmer.java"
@Component
@Order(1)
class CatalogCacheWarmer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CatalogCacheWarmer.class);

    private final CatalogService catalog;

    CatalogCacheWarmer(CatalogService catalog) {
        this.catalog = catalog;
    }

    @Override
    public void run(ApplicationArguments args) {
        long start = System.nanoTime();
        int count = catalog.loadActiveProductsIntoCache();
        log.info("Warmed {} products in {} ms", count, Duration.ofNanos(System.nanoTime() - start).toMillis());
    }
}
```

```yaml title="deployment.yaml (excerpt)"
startupProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  failureThreshold: 30
  periodSeconds: 5
readinessProbe:
  httpGet: { path: /actuator/health/readiness, port: 8080 }
livenessProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
```

```java title="ShopApplication.java (startup tracking)"
public static void main(String[] args) {
    var app = new SpringApplication(ShopApplication.class);
    app.setApplicationStartup(new BufferingApplicationStartup(2048));
    app.run(args);
}
```

### Real-life scenario

A product-search service loaded two million products into a Caffeine cache from an `@Async` listener on `ApplicationReadyEvent`, so startup "looked fast". Readiness went green at once, new pods took traffic with a cold cache, and every rollout caused 90 seconds of 4-second p99 latency while cache misses hammered the database. Moving the load into an `ApplicationRunner` kept readiness at `REFUSING_TRAFFIC` until the cache was warm. Each pod took 40 seconds longer to become ready, but the latency spikes stopped. A startup probe was added so a slow refresh couldn't trip the liveness probe.

### Pitfalls

- Doing heavy work in `@PostConstruct` or constructors. It runs during refresh, slows every test context, and `@Transactional` on a `@PostConstruct` method doesn't go through the proxy.
- Using a TCP readiness probe. The port opens during refresh, before the runners have finished.
- Writing a runner with no timeout around a remote call. One slow dependency then blocks every deployment.
- Letting an optional warm-up throw. Any exception from a runner fails startup, so catch it if the app can work without it.
- Turning on lazy initialization to hide a slow bean. The cost just moves to the first request.
