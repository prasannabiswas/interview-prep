---
id: spring-boot-observability
title: A request fails somewhere across four services and all the user saw was a 500. How do you set up metrics, tracing and logs in Spring Boot 4 so you can follow that one request end to end?
alsoAsked: How do Micrometer metrics, distributed tracing with OpenTelemetry and structured logging fit together in Spring Boot?
followUps:
  - q: Why must outgoing HTTP clients be built from the injected builder for traces to propagate?
    a: >-
      The auto-configured `RestClient.Builder` and `WebClient.Builder` carry the `ObservationRegistry`, so every call
      creates a client span and sends a `traceparent` header. A client made with `RestClient.create()` does neither, and
      the next service starts a new, unrelated trace. Work handed to other threads needs the same care: set
      `spring.task.execution.propagate-context=true` for `@Async` methods on the auto-configured executor (Boot 4.1+),
      or register a `ContextPropagatingTaskDecorator` on your own executor.
  - q: What is metric cardinality, and how does it bite?
    a: >-
      Every unique combination of tag values is a separate time series. Tagging a timer with a user id or a raw URL
      creates millions of series, which can exhaust Prometheus memory and blow up a hosted-metrics bill. Boot tags
      `http.server.requests` with the URI template (`/orders/{id}`), not the actual path, for exactly this reason. Put ids
      on spans and log lines, where high cardinality is fine.
  - q: Boot samples 10% of traces by default. How do you keep the ones you need?
    a: >-
      Set `management.tracing.sampling.probability` per environment: 1.0 in staging, something like 0.1 in busy
      production services. Head sampling decides when the trace starts, so it can't know a request will fail; to keep
      every error and slow trace, export everything to an OpenTelemetry Collector and use tail sampling there. Boot 4.1
      added `management.opentelemetry.tracing.sampler` to choose the sampler itself.
difficulty: medium
tags: [spring, monitoring]
order: 14
answer: >-
  I use three signals, all wired through Micrometer. For metrics, Actuator plus a registry such as Prometheus or OTLP
  gives `http.server.requests` timers by URI template, status and exception, along with JVM, Hikari and executor
  metrics, and I add business counters. For tracing, Micrometer's Observation API instruments Spring MVC, `RestClient`,
  `WebClient`, Kafka and scheduled tasks, and Micrometer Tracing bridges it to a tracer. In Boot 4 the
  `spring-boot-starter-opentelemetry` starter brings the OpenTelemetry SDK and exports traces and metrics over OTLP. W3C
  `traceparent` headers carry the trace between services, as long as clients come from the auto-configured builders. For
  logs, Boot adds the trace and span ids to every log line, and structured logging
  (`logging.structured.format.console=ecs`, available since 3.4) writes JSON so the backend indexes those fields. The
  500 at the edge gives me a trace id, the trace shows which service and span failed, and the logs for that trace id
  show the exception. I set sampling deliberately, since the default is 10%, and keep metric tags low-cardinality.
---

### Definition

| Signal | Boot 4 building blocks | Answers |
| --- | --- | --- |
| Metrics | Micrometer, Actuator, `micrometer-registry-prometheus` or OTLP | "Is it broken, and how often?" |
| Traces | Observation API, Micrometer Tracing, `spring-boot-starter-opentelemetry` (or `spring-boot-starter-zipkin` with Brave) | "Where in the call chain?" |
| Logs | Logback or Log4j2, structured formats `ecs`, `logstash`, `gelf` | "What exactly happened?" |
| Correlation | `traceId` and `spanId` in the MDC, added to log lines by default | Joins the three together |

### Example

```kotlin title="build.gradle.kts (excerpt)"
dependencies {
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springframework.boot:spring-boot-starter-opentelemetry")
    runtimeOnly("io.micrometer:micrometer-registry-prometheus")
}
```

```yaml title="application.yml"
spring:
  application:
    name: order-service
management:
  tracing:
    sampling:
      probability: 0.2
  opentelemetry:
    tracing:
      export:
        otlp:
          endpoint: "http://otel-collector:4318/v1/traces"
  metrics:
    distribution:
      percentiles-histogram:
        http.server.requests: true
  endpoints:
    web:
      exposure:
        include: "health,info,prometheus"
logging:
  structured:
    format:
      console: ecs
```

Boot 4.2 also accepts one shared `management.opentelemetry.otlp.endpoint` for traces, logs and metrics.

```java title="CheckoutService.java"
@Service
class CheckoutService {

    private final RestClient payments;
    private final Counter failedCheckouts;

    CheckoutService(RestClient.Builder builder, MeterRegistry registry) {
        this.payments = builder.baseUrl("http://payment-service").build();
        this.failedCheckouts = Counter.builder("checkout.failures")
                .tag("reason", "payment_declined")
                .register(registry);
    }
}
```

A log line then looks like this (shortened):

```json title="Console output (ECS)"
{"@timestamp":"2026-11-30T10:15:00.067Z","log":{"level":"ERROR","logger":"com.acme.CheckoutService"},"service":{"name":"order-service"},"traceId":"803b448a0489f84084905d3093480352","spanId":"3425f23bb2432450","message":"Payment declined for order 9912"}
```

### Real-life scenario

Customers reported random checkout failures that no single service's logs could explain. After adding the OpenTelemetry starter to all four services and shipping ECS JSON logs, the team took the trace id from one failed request and found the path: order service, then inventory, then a pricing service that timed out after 2 seconds on a cache miss and returned a 500 that inventory turned into a generic error. The `http.server.requests` histogram for the pricing service showed p99 at 2.1 seconds only for one URI template. A missing database index on the pricing lookup was the cause, found in one afternoon instead of a week of log grepping.

### Pitfalls

- Creating HTTP clients with `RestClient.create()` or `new RestTemplate()`. No spans and no propagation.
- Tagging metrics with ids, emails or raw paths. Cardinality explodes; put those on spans and logs.
- Leaving sampling at the default and wondering why the one failed request has no trace.
- Logging plain text in production. Without JSON, the trace id is just part of a string and can't be filtered on reliably.
- Exposing the Prometheus endpoint publicly. Scrape it on the management port.
