---
id: spring-boot-debugging-slow-endpoint
title: The order details endpoint went from 80 ms to 4 seconds at p99 in production, but only for some requests. Walk me through how you would find the cause in a Spring Boot service.
alsoAsked: How do you debug a slow Spring Boot endpoint in production?
followUps:
  - q: How do you read thread dumps for a latency problem?
    a: >-
      Take three to five dumps a few seconds apart and look for many request threads stuck in the same place. Many
      threads waiting in `HikariPool.getConnection` means pool starvation; many `BLOCKED` on one monitor means lock
      contention, so find the owning thread; threads `RUNNABLE` in a socket read means a slow downstream call without a
      timeout; the same frames in your code across dumps point to a CPU hot spot. With virtual threads,
      `jcmd <pid> Thread.dump_to_file -format=json` includes them, while `Thread.print` doesn't show virtual threads.
  - q: What if the cause is garbage collection rather than your code?
    a: >-
      The signs are `jvm.gc.pause` spikes, latency jumps on all endpoints of one pod at once, high CPU at normal traffic,
      and heap-after-GC creeping up, which suggests a leak. Check GC logs (`-Xlog:gc*`), then take a heap dump from an
      affected pod and look for unbounded caches or huge result sets, such as `findAll()` on a table that keeps growing.
      Tune the collector only after fixing the allocation.
  - q: Why not just add more pods?
    a: >-
      More pods help only when the bottleneck is per-pod CPU or threads. If it's the database, a lock or a slow
      dependency, more pods bring more connections and more contention and often make things worse. Find the bottleneck
      first; scale when the evidence says the pods themselves are saturated.
difficulty: hard
tags: [spring, performance, monitoring, senior]
order: 19
answer: >-
  I go from broad to narrow, and I don't restart anything first, because that destroys the evidence. First I scope it
  with `http.server.requests` by URI template, status and instance: one endpoint or all, one pod or every pod, and did
  it begin with a deploy, a traffic change or a dependency? Then I open the trace of one slow request and see which span
  holds the time: a query, an outbound call, or a gap with no span, which means CPU, locks, GC or pool waits inside the
  app. Next I check the pools: Hikari's pending count and acquire time
  show connection starvation, executor metrics show queueing, and JVM metrics show GC pauses. If the database is the
  suspect, I enable SQL or slow-query logging on one instance: the query count per request reveals N+1, and
  `EXPLAIN ANALYZE` reveals a missing index or a changed plan. If the time is inside the JVM, I take a few thread dumps
  seconds apart and record a JFR profile for CPU and allocation hot spots. Then I fix one thing, confirm it with the same
  metric, and add a guard, such as an alert or a query-count test, so it can't regress silently.
---

### Definition

| Step | Tool | What it tells you |
| --- | --- | --- |
| 1. Scope | `http.server.requests` by `uri`, `status`, instance; deploy markers | One endpoint or all, one pod or all, when it started |
| 2. One request | A trace for a slow request | Which span holds the time: database, HTTP call, or a gap inside the app |
| 3. Pools | `hikaricp.connections.pending`, `hikaricp.connections.acquire`, executor metrics | Waiting for connections or threads |
| 4. JVM | `jvm.gc.pause`, heap after GC, `process.cpu.usage` | GC pressure, leaks, CPU saturation |
| 5. SQL | SQL logging, Hibernate statistics, slow-query log, `EXPLAIN ANALYZE` | N+1, missing index, plan change |
| 6. Inside the JVM | Thread dumps, JFR, async-profiler | Lock contention, blocking calls, hot methods |

"Only some requests" is a clue in itself: it usually means the cost depends on the data (big orders, one tenant, one region) or on one bad instance.

### Example

```yaml title="application.yml (temporary diagnostics)"
spring:
  jpa:
    properties:
      hibernate:
        generate_statistics: true
        log_slow_query: 200
management:
  metrics:
    distribution:
      percentiles-histogram:
        http.server.requests: true
```

`log_slow_query` logs any query slower than 200 ms through the `org.hibernate.SQL_SLOW` logger, and statistics log the query count per session.

```bash title="Evidence from one live pod"
curl -s -X POST localhost:8081/actuator/loggers/org.hibernate.SQL \
  -H 'Content-Type: application/json' -d '{"configuredLevel":"DEBUG"}'

for i in 1 2 3; do jcmd 1 Thread.print > threads-$i.txt; sleep 5; done

jcmd 1 JFR.start duration=60s filename=/tmp/slow.jfr
```

Changing a log level through `/actuator/loggers` affects one pod and needs no restart; set it back to `null` when you're done.

```java title="OrderDetailsQueryCountTest.java"
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class OrderDetailsQueryCountTest {

    @Autowired
    MockMvcTester mvc;

    @Autowired
    EntityManagerFactory emf;

    @Test
    void largeOrderLoadsInAFewQueries() {
        var stats = emf.unwrap(SessionFactory.class).getStatistics();
        stats.setStatisticsEnabled(true);
        stats.clear();

        assertThat(mvc.get().uri("/orders/{id}", TestData.ORDER_WITH_200_LINES)).hasStatusOk();

        assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(3);
    }
}
```

### Real-life scenario

After a deploy, p99 for `GET /orders/{id}` jumped from 80 ms to 4 seconds while p50 barely moved. The metrics showed every pod was affected and the start matched the deploy. A slow trace had about 400 short database spans: the release had added "last shipment status" to each order line in the response, and the mapper touched a lazy `shipments` collection per line. Small orders were fine; orders with hundreds of lines ran hundreds of queries, which explained "only some requests". An `@EntityGraph` and a batch fetch size brought it back to three queries, and the query-count test above now fails the build if it regresses.

### Pitfalls

- Restarting the pods before collecting evidence. Thread states, heap contents and the slow behaviour itself disappear.
- Looking at averages. The mean and p50 hide tail latency; use histograms by URI template.
- Turning on DEBUG SQL logging on every pod. Log volume can slow the service further; change one pod through `/actuator/loggers`.
- Profiling against a dev database with 100 rows. Data-dependent problems only show with production-like volumes.
- Expecting `jcmd` in a JRE-only image. Use an ephemeral debug container with a JDK, or the Actuator `threaddump` endpoint behind authentication.
