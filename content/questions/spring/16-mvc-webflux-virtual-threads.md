---
id: spring-mvc-webflux-virtual-threads
title: A new service calls three downstream APIs per request and must hold 5,000 requests in flight. Would you build it on Spring MVC, WebFlux, or MVC with virtual threads?
alsoAsked: When would you choose Spring WebFlux over Spring MVC, and where do virtual threads fit in?
followUps:
  - q: What is backpressure, and does Spring MVC have it?
    a: >-
      Backpressure lets a consumer tell a producer how much it can take: a Reactive Streams subscriber calls
      `request(n)`, and the producer sends no more than that. In WebFlux it can run end to end, from an R2DBC result set
      through operators to the HTTP response, where TCP flow control slows the source down. MVC, with or without virtual
      threads, has no such signal; you bound load with pools, semaphores, bounded queues and timeouts instead.
  - q: What happens if a WebFlux handler calls a blocking JDBC method?
    a: >-
      It blocks one of the few Netty event-loop threads, roughly one per CPU core, and every other request on that loop
      stalls until the call returns. Use a reactive driver such as R2DBC, or, if a blocking library is unavoidable,
      wrap it in `Mono.fromCallable(...)` with `subscribeOn(Schedulers.boundedElastic())`. BlockHound can detect blocking
      calls on event-loop threads in tests.
  - q: What are the catches with virtual threads in Spring MVC?
    a: >-
      Tomcat's 200-thread limit used to cap concurrency for free; with virtual threads nothing does, so the
      connection pool or a downstream service becomes the queue, and you need explicit limits. On Java 21 to 23 a
      virtual thread blocking inside `synchronized` pins its carrier thread; Java 24 removed that for `synchronized`.
      CPU-bound work gains nothing, and libraries that cache large objects in `ThreadLocal`s now make one copy per
      request instead of one per pooled thread.
difficulty: hard
tags: [spring, concurrency, performance, senior]
order: 16
answer: >-
  Classic Spring MVC is thread-per-request on the blocking Servlet API: each in-flight request holds a platform thread
  while it waits on I/O, and Tomcat allows 200 by default, so 5,000 slow calls means thousands of threads or a long
  queue. WebFlux is non-blocking: a few event-loop threads serve all requests, code is written with Reactor's `Mono`
  and `Flux`, and Reactive Streams gives you backpressure. The catch is that the whole path must be non-blocking, with
  `WebClient` and R2DBC, and one blocking call stalls an event loop. MVC on virtual threads, which is Java 21+ with
  `spring.threads.virtual.enabled=true` in Boot, keeps plain imperative code, JDBC and `RestClient`, while a blocked
  request costs almost nothing because its virtual thread unmounts from the carrier. For this service I'd choose MVC on
  virtual threads, fan out the three calls concurrently, and add explicit limits and timeouts, because nothing caps
  concurrency for me any more. I'd pick WebFlux for streaming, such as server-sent events or many long-lived WebSocket
  connections, for gateways, or where the rest of the stack is already reactive.
---

### Definition

| | MVC on platform threads | MVC on virtual threads | WebFlux |
| --- | --- | --- | --- |
| Programming model | Imperative, blocking | Imperative, blocking | Reactive `Mono`/`Flux`, non-blocking |
| What limits concurrency | The request thread pool (Tomcat: 200 by default) | Downstream resources: connection pools, remote rate limits | Downstream resources |
| Database access | JDBC, JPA | JDBC, JPA | R2DBC or other reactive drivers |
| HTTP client | `RestClient` | `RestClient` | `WebClient` |
| Backpressure | No | No | Yes, through Reactive Streams demand |
| Stack traces and debugging | Normal | Normal | Fragmented across operators |
| Good fit | Typical CRUD services | High-concurrency blocking I/O | Streaming, long-lived connections, gateways |

### Example

```properties title="application.properties"
spring.threads.virtual.enabled=true
```

```java title="DashboardController.java (MVC on virtual threads)"
@RestController
class DashboardController {
    private final RestClient api;

    DashboardController(RestClient api) {
        this.api = api;
    }

    @GetMapping("/dashboard/{userId}")
    Dashboard dashboard(@PathVariable long userId) throws Exception {
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            Future<Profile> profile = executor.submit(() ->
                    api.get().uri("/profiles/{id}", userId).retrieve().body(Profile.class));
            Future<OrderSummary> orders = executor.submit(() ->
                    api.get().uri("/orders/summary/{id}", userId).retrieve().body(OrderSummary.class));
            Future<Offers> offers = executor.submit(() ->
                    api.get().uri("/offers/{id}", userId).retrieve().body(Offers.class));
            return new Dashboard(profile.get(), orders.get(), offers.get());
        }
    }
}
```

```java title="DashboardController.java (WebFlux)"
@RestController
class DashboardController {
    private final WebClient api;

    DashboardController(WebClient api) {
        this.api = api;
    }

    @GetMapping("/dashboard/{userId}")
    Mono<Dashboard> dashboard(@PathVariable long userId) {
        Mono<Profile> profile = api.get().uri("/profiles/{id}", userId).retrieve().bodyToMono(Profile.class);
        Mono<OrderSummary> orders = api.get().uri("/orders/summary/{id}", userId).retrieve().bodyToMono(OrderSummary.class);
        Mono<Offers> offers = api.get().uri("/offers/{id}", userId).retrieve().bodyToMono(Offers.class);
        return Mono.zip(profile, orders, offers)
                .map(all -> new Dashboard(all.getT1(), all.getT2(), all.getT3()));
    }
}
```

Both make the three calls concurrently, so latency is roughly the slowest call. The first reads like ordinary Java and debugs like it; the second needs every library on the path to be non-blocking.

### Real-life scenario

A team enabled virtual threads on a busy MVC service and load tests looked great until a traffic spike. Before, Tomcat's 200 threads had quietly limited how many requests could reach the database; now 3,000 virtual threads queued for 30 Hikari connections, waited the full 30-second connection timeout and failed together. They added a concurrency limit in front of the database-heavy endpoints, shortened the connection timeout so overload failed fast, and kept virtual threads.

### Pitfalls

- Calling blocking code (JDBC, a blocking SDK, `Thread.sleep`) on a WebFlux event loop.
- Expecting virtual threads to speed up CPU-bound work. They only make waiting cheap.
- Removing the implicit thread-pool limit without adding explicit limits and timeouts for downstream resources.
- Choosing WebFlux for "performance" when the service has no streaming needs and the team doesn't know Reactor.
- Long blocking calls inside `synchronized` on Java 21 to 23 with virtual threads. They pin the carrier thread.
