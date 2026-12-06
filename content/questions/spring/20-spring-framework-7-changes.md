---
id: spring-framework-7-changes
title: Your team is moving a service from Spring Framework 6.2 to 7. What changed that you'd plan for, and which new features would you actually use?
alsoAsked: What is new in Spring Framework 7 compared with Spring 6?
followUps:
  - q: How does the built-in API versioning work?
    a: >-
      You tell Spring where the version lives, in `WebMvcConfigurer.configureApiVersioning`, for example
      `configurer.useRequestHeader("API-Version")`; a query parameter, path segment or media type parameter also work.
      Then mappings declare `version = "1.1"` for exactly that version or `version = "1.2+"` for 1.2 and later supported
      versions. An unsupported version is rejected with a 400, and a deprecation handler can add `Deprecation`, `Sunset`
      and `Link` headers. `RestClient`, `WebClient` and HTTP interfaces can send the version too.
  - q: What do `@Retryable` and `@ConcurrencyLimit` give you, and how are they enabled?
    a: >-
      They bring retry and concurrency limiting into the core framework, so simple cases no longer need the separate
      Spring Retry project. Enable them with `@EnableResilientMethods` on a configuration class. `@Retryable` defaults to
      retrying any exception up to 3 times, so 4 attempts in total, with a 1-second delay, and supports `includes`,
      `excludes`, `multiplier`, `jitter` and `maxDelay`; it also works on reactive return types. `@ConcurrencyLimit(n)`
      caps how many threads run the method at once, which is useful with virtual threads. Both are proxy-based.
  - q: What does JSpecify null-safety change for application code?
    a: >-
      Spring's own APIs are now annotated with JSpecify, so Kotlin and tools like NullAway see exactly which parameters
      and return values can be null. Spring's old `org.springframework.lang.@Nullable` family is deprecated. In your own
      code, put `@NullMarked` in `package-info.java` so non-null is the default and mark exceptions with
      `org.jspecify.annotations.@Nullable`, which is a type-use annotation, so arrays are written `Object @Nullable []`.
      Kotlin code may see new compile errors where Spring's nullability got more precise.
difficulty: easy
tags: [spring, upgrades]
order: 20
answer: >-
  Spring Framework 7.0 shipped in November 2025 as the base for Spring Boot 4. The Java baseline stays at 17, with
  Java 25 recommended, but the Jakarta EE baseline moves to EE 11: Servlet 6.1, JPA 3.2 and Bean Validation 3.1, which
  means Tomcat 11 or Jetty 12.1, Hibernate ORM 7 and Hibernate Validator 9, and Undertow support is gone. Jackson 3 is
  now the default, in the new `tools.jackson` packages, and Jackson 2 support is deprecated. Null-safety moved to
  JSpecify annotations. Removals I'd check for are `javax.annotation` and `javax.inject` support, `ListenableFuture`,
  and the suffix and trailing-slash path-matching options; deprecations include JUnit 4 support and `RestTemplate`,
  which 7.1 formally marks for removal in Spring 8. The features I'd actually use are first-class API versioning in MVC,
  WebFlux and the HTTP clients, `@Retryable` and `@ConcurrencyLimit` in core, HTTP service groups for declarative
  clients, `BeanRegistrar` for programmatic bean registration, and `RestTestClient` for testing. I'd first get to the
  latest 6.2.x with no deprecation warnings, then upgrade.
---

### Definition

| Area | Spring Framework 6.x | Spring Framework 7 |
| --- | --- | --- |
| Java | 17+ | 17+, Java 25 recommended |
| Jakarta EE | 9/10 (Servlet 6.0, JPA 3.1) | 11 (Servlet 6.1, JPA 3.2, Bean Validation 3.1) |
| Servers | Tomcat 10.1, Jetty 12, Undertow | Tomcat 11, Jetty 12.1; Undertow removed |
| JSON | Jackson 2 | Jackson 3 by default (`tools.jackson`); Jackson 2 deprecated |
| Null-safety | `org.springframework.lang` (JSR 305 semantics) | JSpecify (`@NullMarked`, `@Nullable`); old annotations deprecated |
| HTTP clients | `RestTemplate`, `RestClient`, `WebClient` | `RestTemplate` deprecated (for removal since 7.1); HTTP service groups |
| Retry | Separate Spring Retry project | `@Retryable`, `@ConcurrencyLimit`, `RetryTemplate` in core |
| API versioning | Hand-rolled in paths or headers | Built in for MVC, WebFlux and clients |
| Testing | JUnit 5, JUnit 4 supported | JUnit 6 baseline; JUnit 4 support deprecated; new `RestTestClient` |
| Bean registration | `@Bean`, scanning, `BeanDefinitionRegistryPostProcessor` | Adds `BeanRegistrar` for programmatic registration |

Removed in 7.0: `javax.annotation`/`javax.inject` support, `ListenableFuture`, the `spring-jcl` module, suffix-pattern and trailing-slash matching options, path-extension content negotiation, and OkHttp3 support. `HttpHeaders` also no longer implements `MultiValueMap`.

### Example

```java title="package-info.java"
@NullMarked
package com.shop.orders;

import org.jspecify.annotations.NullMarked;
```

```java title="WebConfig.java"
@Configuration
class WebConfig implements WebMvcConfigurer {

    @Override
    public void configureApiVersioning(ApiVersionConfigurer configurer) {
        configurer.useRequestHeader("API-Version");
    }
}
```

```java title="AccountController.java"
@RestController
@RequestMapping("/accounts/{id}")
class AccountController {
    private final AccountService accounts;

    AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping(version = "1.1")
    AccountV1 getV1(@PathVariable long id) {
        return AccountV1.from(accounts.get(id));
    }

    @GetMapping(version = "1.2+")
    AccountV2 get(@PathVariable long id) {
        return AccountV2.from(accounts.get(id));
    }
}
```

```java title="ShippingQuotes.java"
@Configuration
@EnableResilientMethods
class ResilienceConfig {}

@Service
class ShippingQuotes {
    private final ShippingClient client;

    ShippingQuotes(ShippingClient client) {
        this.client = client;
    }

    @ConcurrencyLimit(20)
    @Retryable(includes = ShippingUnavailableException.class, maxRetries = 3, delay = 200, multiplier = 2, jitter = 50)
    public Quote quote(Parcel parcel) {
        return client.quote(parcel);
    }
}
```

A request with `API-Version: 1.1` reaches `getV1`; 1.2 and later supported versions reach `get`. A failing quote call is retried with exponential back-off, and at most 20 calls run at once.

### Real-life scenario

After a Spring 7 upgrade, a legacy module compiled and started cleanly, but its reference-data cache was always empty. The module still used `javax.annotation.PostConstruct` from an old jar on the classpath. Spring 6 had still honoured the `javax` annotations when present, but Spring 7 removed that support, so the init method was silently never called. Switching the import to `jakarta.annotation.PostConstruct` fixed it, and the team added a build check that bans `javax.annotation` and `javax.inject` imports.

### Pitfalls

- Leftover `javax.annotation` or `javax.inject` annotations. They compile but are silently ignored.
- Custom Jackson modules, serializers and `Jackson2ObjectMapperBuilder` code. Jackson 3 uses new packages and builders such as `JsonMapper.builder()`, though annotations stay in `com.fasterxml.jackson.annotation`.
- Code that treated `HttpHeaders` as a `Map` or `MultiValueMap`. It no longer compiles.
- Upgrading Spring Framework, Spring Boot, Spring Security and Hibernate in one step without first clearing 6.2 deprecation warnings.
