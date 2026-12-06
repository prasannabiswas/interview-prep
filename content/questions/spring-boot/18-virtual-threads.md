---
id: spring-boot-virtual-threads
title: You turn on `spring.threads.virtual.enabled=true` hoping to serve ten times more concurrent requests. What actually changes in a Boot app, what can go wrong, and when would you leave it off?
alsoAsked: How do virtual threads work in Spring Boot, and what is thread pinning?
followUps:
  - q: Once threads are no longer the limit, how do you protect downstream systems?
    a: >-
      With explicit limits. Size the Hikari pool from the database and give `connection-timeout` a few seconds so
      waiters fail fast. Put a `Semaphore`, or Spring Framework 7's `@ConcurrencyLimit` with `@EnableResilientMethods`,
      in front of slow or rate-limited partners, and use a rate limiter where the partner has a per-second quota. Add
      timeouts to every outbound call, because a virtual thread will wait for as long as you let it.
  - q: What is pinning, and is it still a problem?
    a: >-
      Before JDK 24, a virtual thread that blocked inside a `synchronized` block or in `Object.wait()` could not unmount
      from its carrier, so it held one of the few platform threads (about one per core). A handful of pinned threads
      could stall the whole app. JEP 491 in JDK 24 removed that for `synchronized`, and JDK 25 LTS includes the fix.
      Native code still pins. JFR's `jdk.VirtualThreadPinned` event shows where; on Java 21, swap `synchronized` for a
      `ReentrantLock` on hot I/O paths.
  - q: Virtual threads or WebFlux?
    a: >-
      Virtual threads keep ordinary blocking code, readable stack traces and JDBC/JPA, and give most of the scalability
      a typical CRUD service needs. WebFlux needs non-blocking libraries end to end, such as R2DBC, and is harder to
      debug, but it has backpressure and streaming built in. For a JDBC-based service, I'd try virtual threads first;
      WebFlux still fits streaming-heavy or already-reactive systems.
difficulty: medium
tags: [spring, concurrency, performance]
order: 18
answer: >-
  On Java 21 or later, the property makes Tomcat and Jetty handle each request on a virtual thread. The
  `applicationTaskExecutor` used by `@Async` becomes a virtual-thread `SimpleAsyncTaskExecutor`, the `@Scheduled`
  scheduler uses virtual threads, Kafka and RabbitMQ listeners get virtual-thread executors, and in Boot 4 so do HTTP
  clients backed by the JDK `HttpClient`. A virtual thread is cheap and unmounts from its carrier thread while it blocks
  on I/O, so blocking code can keep many more requests in flight, and pool settings such as
  `server.tomcat.threads.max` stop having any effect. Nothing gets faster, though: you remove a limit that was quietly
  protecting your database and partners. With thousands of virtual threads and a pool of 10 connections, requests pile
  up on `getConnection()` and time out together, so you need explicit limits such as a sized pool, `@ConcurrencyLimit`
  and timeouts. Pinning inside `synchronized` was fixed in JDK 24 by JEP 491. I'd leave virtual threads off for
  CPU-bound work, on Java 21 with heavy `synchronized` I/O, and for code that keeps big per-thread `ThreadLocal`
  caches.
---

### Definition

| Component | With `spring.threads.virtual.enabled=true` |
| --- | --- |
| Tomcat and Jetty request handling | One virtual thread per request; `server.tomcat.threads.*` no longer applies |
| `applicationTaskExecutor` (`@Async`, MVC async) | `SimpleAsyncTaskExecutor` on virtual threads |
| `taskScheduler` (`@Scheduled`) | `SimpleAsyncTaskScheduler` on virtual threads |
| Kafka and RabbitMQ listener containers | Virtual-thread executors |
| JDK `HttpClient`-backed HTTP clients | Use virtual threads (Boot 4.0 and later) |

| Good fit | Poor fit |
| --- | --- |
| Many concurrent requests that mostly wait on I/O | CPU-bound work such as image processing or heavy JSON transformations |
| Blocking JDBC, `RestClient`, file I/O | Libraries that block inside `synchronized` on Java 21–23 |
| Replacing hand-tuned thread pools | Code that relies on per-thread `ThreadLocal` caches (now one per request) |

Virtual threads are daemon threads. An app whose only work is `@Scheduled` jobs can exit right after startup, so set `spring.main.keep-alive=true`.

### Example

```yaml title="application.yml"
spring:
  threads:
    virtual:
      enabled: true
  main:
    keep-alive: true
  datasource:
    hikari:
      maximum-pool-size: 20
      connection-timeout: 2000
```

```java title="ShippingRatesClient.java"
@Configuration
@EnableResilientMethods
class ResilienceConfig {
}

@Service
class ShippingRatesClient {

    private final RestClient rest;

    ShippingRatesClient(RestClient.Builder builder) {
        this.rest = builder.baseUrl("https://rates.partner.example").build();
    }

    @ConcurrencyLimit(20)
    public RateQuote quote(Shipment shipment) {
        return rest.post().uri("/v2/quotes").body(shipment).retrieve().body(RateQuote.class);
    }
}
```

The partner allows 20 concurrent calls. A fixed thread pool used to enforce that as a side effect; with virtual threads, the limit has to be written down. `@ConcurrencyLimit` makes extra callers wait for a free slot, so keep the client's own timeouts short.

```bash title="Find pinned virtual threads with JFR"
java -XX:StartFlightRecording=duration=60s,filename=pinning.jfr -jar app.jar
jfr print --events jdk.VirtualThreadPinned pinning.jfr
```

### Real-life scenario

A reporting service turned on virtual threads before a seasonal peak. Throughput didn't rise; instead, a spike produced a wall of `Connection is not available` errors. With the old 200-thread Tomcat pool, at most 200 requests had been waiting for the 30 database connections and the rest queued cheaply in the socket backlog. With virtual threads, all 4,000 in-flight requests reached `getConnection()`, waited the full 30 seconds and failed together. The team cut `connection-timeout` to 2 seconds, added a concurrency limit on the report endpoint that returned 429 when full, and kept virtual threads, which still removed thread-pool tuning from the rest of the service.

### Pitfalls

- Expecting lower latency. Virtual threads raise concurrency for blocking I/O; a slow query is exactly as slow.
- Forgetting that thread pools were acting as bulkheads. Add explicit limits for the database and every partner.
- Running on Java 21 with libraries that do I/O inside `synchronized`. Carriers get pinned; use JDK 24+ or check JFR first.
- Pooling virtual threads. They are meant to be created per task; a pool of them brings back the old limits.
- Scheduler-only apps exiting at startup because every thread is a daemon. Set `spring.main.keep-alive=true`.
