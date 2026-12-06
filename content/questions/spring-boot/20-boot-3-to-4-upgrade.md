---
id: spring-boot-boot-3-to-4-upgrade
title: You're leading the upgrade of 30 services from Spring Boot 3.5 to 4.x. What changed, what breaks first, and how do you plan the migration?
alsoAsked: What are the main changes in Spring Boot 4 compared with Spring Boot 3?
followUps:
  - q: What breaks when an app moves from Jackson 2 to Jackson 3?
    a: >-
      Packages move from `com.fasterxml.jackson` to `tools.jackson`, except the annotations, which stay in
      `com.fasterxml.jackson.annotation`. Boot now auto-configures a `JsonMapper`, so a custom `ObjectMapper` bean no
      longer replaces it; define a `JsonMapper` or use a `JsonMapperBuilderCustomizer`, the renamed
      `Jackson2ObjectMapperBuilderCustomizer`. `@JsonComponent` became `@JacksonComponent`, `spring.jackson.read.*` and
      `write.*` moved under `spring.jackson.json.*`, and Jackson 3 exceptions are unchecked.
      `spring.jackson.use-jackson2-defaults=true` keeps the old defaults during the move, and the deprecated
      `spring-boot-jackson2` module exists for libraries that still need Jackson 2.
  - q: What are the classic starters for, and why not keep them?
    a: >-
      `spring-boot-starter-classic` and `spring-boot-starter-test-classic` put every Boot module on the classpath
      without their third-party dependencies, which recreates the Boot 3 "all auto-configuration available" setup. That
      gets a service compiling quickly so you can fix imports and properties. Keeping them hides which starters the
      service really needs and drags in modules it doesn't use, so the migration guide recommends replacing them with
      the specific starters afterwards.
  - q: How would you use the new HTTP service clients in an upgraded service?
    a: >-
      Declare an interface with `@HttpExchange` methods, register it with
      `@ImportHttpServices(group = "payments", types = PaymentsClient.class)`, and configure the group under
      `spring.http.serviceclient.payments.*` (base URL, timeouts, headers, SSL bundle). Spring creates the
      implementation on top of `RestClient`, and you inject the interface. It's a good replacement for hand-written
      `RestTemplate` wrappers, especially since Boot 4.2 deprecates its `RestTemplate` support.
difficulty: medium
tags: [spring, upgrades]
order: 20
answer: >-
  Boot 4.0 shipped in November 2025 on Spring Framework 7 and Jakarta EE 11 (Servlet 6.1, JPA 3.2), with Java 17 still
  the minimum and Kotlin 2.2 and GraalVM 25 as new baselines. The biggest structural change is modularisation: the big
  auto-configuration jar was split into focused modules with matching starters and test starters. Technologies that used
  to work with just the library, such as Flyway and Liquibase, now need their starter, and `spring-boot-starter-web` is
  now `spring-boot-starter-webmvc`. Jackson 3 is the default, with a `JsonMapper` bean and renamed customizers. Removed:
  Undertow, `@MockBean` and `@SpyBean`, embedded launch scripts, the classic loader, Spring Retry's dependency management
  and everything deprecated in 3.x. New: HTTP service clients, API versioning, an OpenTelemetry starter, JSpecify
  nullability annotations, and probes enabled by default. My plan: move every service to the latest 3.5.x with no
  deprecation warnings, upgrade one pilot service with the classic starters and the properties migrator to get it
  running, swap in the real starters, write down every fix, then roll out in waves while comparing error rates,
  latency and startup time.
---

### Definition

| Area | Boot 3.5 | Boot 4 |
| --- | --- | --- |
| Foundation | Spring Framework 6.2, Jakarta EE 10 | Spring Framework 7 (7.1 in Boot 4.2), Jakarta EE 11 |
| Java | 17+ | 17+ (Boot 4.2 is compatible up to Java 27) |
| Auto-configuration | A few large jars | Focused `spring-boot-<technology>` modules, packages `org.springframework.boot.<technology>` |
| Starters | Some technologies had none | One starter and one test starter per technology |
| JSON | Jackson 2, `ObjectMapper` | Jackson 3, `JsonMapper`; Jackson 2 only as a deprecated module |
| Embedded servers | Tomcat, Jetty, Undertow | Tomcat 11, Jetty 12.1 (Undertow dropped: no Servlet 6.1 support) |
| Test mocks | `@MockBean` deprecated | `@MockitoBean`, `@MockitoSpyBean` only |
| Retry | Spring Retry managed | Framework 7 `@Retryable`, `@ConcurrencyLimit` |
| Null safety | Spring's own annotations | JSpecify annotations |
| Kubernetes probes | On when running on Kubernetes | Always on |
| Testcontainers | 1.x | 2.0 |

| Boot 3.5 dependency | Boot 4 replacement |
| --- | --- |
| `spring-boot-starter-web` | `spring-boot-starter-webmvc` (old name deprecated) |
| `org.flywaydb:flyway-core` alone | `spring-boot-starter-flyway` |
| `org.springframework.kafka:spring-kafka` alone | `spring-boot-starter-kafka` |
| `spring-boot-starter-aop` | `spring-boot-starter-aspectj` (check you still need it) |
| `spring-boot-starter-test` | `spring-boot-starter-<technology>-test`, which bring it in |

After 4.0: 4.1 (June 2026) added gRPC support and removed the `layertools` jar mode; 4.2 (November 2026) deprecated `RestTemplate` and `TestRestTemplate` support in favour of `RestClient` and `RestTestClient`, and deprecated its Apache Pulsar support.

### Example

```kotlin title="build.gradle.kts (a pilot service on Boot 4.2)"
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.springframework.boot:spring-boot-starter-kafka")
    runtimeOnly("org.flywaydb:flyway-database-postgresql")
    runtimeOnly("org.springframework.boot:spring-boot-properties-migrator")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
}
```

`spring-boot-properties-migrator` reports renamed properties at startup and maps them temporarily; remove it once the warnings are gone.

```java title="JacksonConfig.java (replaces a Boot 3 ObjectMapper bean)"
@Configuration
class JacksonConfig {

    @Bean
    JsonMapperBuilderCustomizer snakeCase() {
        return builder -> builder.propertyNamingStrategy(PropertyNamingStrategies.SNAKE_CASE);
    }
}
```

API versioning and HTTP service clients, both new in Boot 4:

```yaml title="application.yml"
spring:
  mvc:
    apiversion:
      default: "1.0"
      use:
        header: "API-Version"
  http:
    serviceclient:
      payments:
        base-url: "https://payments.internal"
        read-timeout: 2s
```

```java title="OrderController.java"
@RestController
@RequestMapping("/orders")
class OrderController {

    @GetMapping(path = "/{id}", version = "1.0")
    OrderV1 getV1(@PathVariable long id) {
        return orders.v1(id);
    }

    @GetMapping(path = "/{id}", version = "2.0")
    OrderV2 getV2(@PathVariable long id) {
        return orders.v2(id);
    }
}
```

```java title="PaymentsClient.java"
@HttpExchange("/v1/payments")
public interface PaymentsClient {

    @PostExchange
    PaymentResult charge(@RequestBody ChargeRequest request);

    @GetExchange("/{id}")
    PaymentResult find(@PathVariable String id);
}
```

```java title="ShopApplication.java"
@SpringBootApplication
@ImportHttpServices(group = "payments", types = PaymentsClient.class)
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}
```

### Real-life scenario

The pilot service compiled after the classic starters went in and `@MockBean` became `@MockitoBean`, but three problems only showed at run time. Flyway migrations stopped running because only `flyway-core` was declared, and `ddl-auto=validate` failed on a missing column. The team's custom `ObjectMapper` bean, which set snake_case naming, was ignored because Boot now builds its own `JsonMapper`, so API responses switched to camelCase; contract tests caught it before production. And one service still used Undertow, so it moved to Tomcat. Each finding went into a shared checklist, and the other 29 services upgraded in three waves with far fewer surprises.

### Pitfalls

- Jumping straight from an old 3.x release. Upgrade to the latest 3.5.x and clear deprecation warnings first; everything deprecated in 3.x is gone.
- Leaving `spring-boot-properties-migrator` or the classic starters in place for good.
- Assuming a custom `ObjectMapper` bean still configures Spring MVC's JSON. Define a `JsonMapper` or a customizer.
- Upgrading Boot without checking Spring Cloud and other libraries that pin their own Spring versions.
- Publishing an in-house starter that targets both Boot 3 and 4 from one artifact. The migration guide strongly discourages it; ship separate versions.
