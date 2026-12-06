---
id: spring-http-clients
title: You're adding calls to a payments API in a Spring 7 service. Would you use `RestTemplate`, `RestClient`, `WebClient` or an HTTP interface client, and why?
alsoAsked: What is the difference between RestTemplate, RestClient and WebClient?
followUps:
  - q: How do you migrate a codebase full of `RestTemplate` calls?
    a: >-
      Incrementally. `RestClient.create(restTemplate)` or `RestClient.builder(restTemplate)` builds a `RestClient` that
      reuses the template's request factory, message converters and interceptors, so new call sites can use the fluent
      API with the same configuration. Then convert old call sites one by one, often into HTTP interfaces, and delete the
      template when nothing uses it.
  - q: What does `RestClient` do on a 404 or 500, and how do you change that?
    a: >-
      `retrieve()` throws a `RestClientResponseException` subclass for any 4xx or 5xx, such as
      `HttpClientErrorException.NotFound`. Override it per call with `.onStatus(predicate, handler)`, or for every call
      with `defaultStatusHandler` on the builder, for example to turn a 503 into your own
      `PaymentsUnavailableException`. Status handlers don't apply to `exchange()`, where you handle the raw response
      yourself.
  - q: What problem do Spring 7's HTTP service groups solve?
    a: >-
      Before 7.0, each HTTP interface needed its own `RestClient` and `HttpServiceProxyFactory` bean, which is a lot of
      boilerplate when a service talks to many APIs. `@ImportHttpServices(group = ..., types = ...)` or
      `basePackageClasses` registers the interfaces as beans in named groups, the interfaces in a group share one
      configured client, and a `RestClientHttpServiceGroupConfigurer` sets the base URL, headers and error handling per
      group.
difficulty: easy
tags: [spring, networking]
order: 17
answer: >-
  For new blocking code I use `RestClient`, introduced in Spring 6.1: a fluent API on the same infrastructure as
  `RestTemplate`, with request factories, message converters and interceptors, and it fits well with virtual threads.
  `RestTemplate` is on its way out: the Spring 7.0 docs deprecate it, 7.1 marks it `@Deprecated(forRemoval = true)`, and
  removal is planned for Spring 8, so I keep it only in existing code. `WebClient` is the non-blocking client from
  WebFlux, the right choice in reactive applications or for streaming responses, but not worth pulling Reactor into an
  MVC app just to call `.block()`. For an API with several endpoints, I'd declare an HTTP interface: a Java interface
  with `@GetExchange` and `@PostExchange` methods that Spring implements on top of `RestClient` or `WebClient`. Spring 7
  adds HTTP service groups, so `@ImportHttpServices` registers those interfaces as beans and configures each group's
  client in one place. Whatever the client, I set connect and read timeouts and decide how 4xx and 5xx responses map to
  exceptions.
---

### Definition

| Client | Style | Status in Spring 7 | Use for |
| --- | --- | --- | --- |
| `RestTemplate` | Blocking, template methods | Deprecated in the 7.0 docs; `@Deprecated(forRemoval = true)` in 7.1; removal planned for 8.0 | Existing code only |
| `RestClient` (6.1+) | Blocking, fluent | The recommended blocking client | New blocking code, MVC, virtual threads |
| `WebClient` | Non-blocking, Reactor | Actively maintained | Reactive applications, streaming |
| HTTP interface (`@HttpExchange`) | Declarative interface | Groups via `@ImportHttpServices` added in 7.0 | Many endpoints of one API, shared configuration |

`RestClient`, `WebClient` and HTTP interfaces also support Spring 7's API versioning on the client side, for example `RestClient.builder().defaultApiVersion("1.2").apiVersionInserter(ApiVersionInserter.useHeader("API-Version"))`.

### Example

```java title="PaymentsClient.java"
@HttpExchange("/v1/payments")
public interface PaymentsClient {

    @PostExchange
    PaymentResponse create(@RequestBody CreatePayment request, @RequestHeader("Idempotency-Key") String idempotencyKey);

    @GetExchange("/{id}")
    PaymentResponse get(@PathVariable String id);
}
```

```java title="HttpClientsConfig.java (Spring 7 service group)"
@Configuration
@ImportHttpServices(group = "payments", types = PaymentsClient.class)
class HttpClientsConfig {

    @Bean
    RestClientHttpServiceGroupConfigurer paymentsGroup(@Value("${payments.base-url}") String baseUrl) {
        return groups -> groups.filterByName("payments").forEachClient((group, builder) -> builder
                .baseUrl(baseUrl)
                .defaultStatusHandler(HttpStatusCode::is5xxServerError, (request, response) -> {
                    throw new PaymentsUnavailableException(response.getStatusCode());
                }));
    }
}
```

Any bean can now take `PaymentsClient` in its constructor. Without groups, the same client is built by hand:

```java title="PaymentsClientConfig.java (without groups)"
@Bean
PaymentsClient paymentsClient(RestClient.Builder builder, @Value("${payments.base-url}") String baseUrl) {
    RestClient restClient = builder.baseUrl(baseUrl).build();
    return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(restClient))
            .build()
            .createClient(PaymentsClient.class);
}
```

### Real-life scenario

A payments provider started hanging for two minutes per call during an incident. The service used a `RestTemplate` built with the default request factory, which has no read timeout, so every Tomcat thread ended up waiting on a socket and the health check stopped answering. Kubernetes kept restarting pods that immediately filled up again. Moving to an HTTP interface on `RestClient` with a 2-second connect and 5-second read timeout, plus a clear `PaymentsUnavailableException` mapped to a 503, turned the outage into degraded checkout instead of a dead service.

### Pitfalls

- Starting new code on `RestTemplate`. It is deprecated for removal.
- Adding WebFlux to an MVC app only to use `WebClient` and calling `.block()` everywhere. `RestClient` does the same job without Reactor.
- No timeouts. A hung downstream ties up threads and connections indefinitely.
- Retrying non-idempotent `POST` calls without an idempotency key, which can charge a customer twice.
