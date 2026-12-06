---
id: spring-boot-testcontainers-service-connection
title: Your integration tests run on H2, production runs PostgreSQL, and a query that passed CI failed in production. How do you test against the real database with Testcontainers, and what does `@ServiceConnection` save you?
alsoAsked: How do Testcontainers, @ServiceConnection and Docker Compose support work in Spring Boot?
followUps:
  - q: Should the container be a Spring `@Bean` or a static `@Container` field with `@Testcontainers`?
    a: >-
      Prefer the bean. Spring then starts the container before the beans that need it, stops it after them, and shares
      it across every test class that reuses the cached context. The JUnit extension stops a static container when its
      test class finishes, but Spring may keep the cached context, so a later class can get a context pointing at a
      stopped database. Beans, or `@ImportTestcontainers` with container interfaces, avoid that.
  - q: How do you run the app locally against containers without installing PostgreSQL?
    a: >-
      Either add a `TestShopApplication` in `src/test/java` that calls
      `SpringApplication.from(ShopApplication::main).with(TestcontainersConfiguration.class).run(args)` and start it
      with `./gradlew bootTestRun`, or add `spring-boot-docker-compose` as a `developmentOnly` dependency next to a
      `compose.yaml`. Boot then runs `docker compose up` on startup, creates connection details from the running
      services, and runs `docker compose stop` on shutdown. Docker Compose support is skipped in tests unless you set
      `spring.docker.compose.skip.in-tests=false`.
  - q: How do you keep container-based tests fast?
    a: >-
      Share one context so the container starts once per run, avoid `@DirtiesContext`, use small images such as
      `postgres:17-alpine`, and clean data by truncating tables instead of restarting containers. For local runs,
      Testcontainers' reuse mode can keep a container alive between runs; leave it off in CI so every build starts
      clean.
difficulty: easy
tags: [spring, testing, tooling]
order: 12
answer: >-
  Testcontainers starts real services such as PostgreSQL, Kafka or Redis in Docker for the test run, so queries,
  migrations and database-specific features run on the same engine as production. Before Boot 3.1 you copied the
  container's random port and credentials into `spring.datasource.*` with `@DynamicPropertySource`. With
  `@ServiceConnection` on the container, Boot reads the host, port and credentials from it and registers a
  `ConnectionDetails` bean, here `JdbcConnectionDetails`, which the datasource auto-configuration uses instead of the
  properties. I declare containers as beans in a `@TestConfiguration`, so Spring manages their lifecycle and every test
  that shares the cached context shares one container. The same configuration can start the app locally through
  `SpringApplication.from(...).with(...)`. Boot's Docker Compose support is the other local option: it runs the services
  in `compose.yaml` on startup and creates the same connection details.
---

### Definition

| Piece | Role |
| --- | --- |
| Testcontainers | Starts and stops Docker containers from Java |
| `@ServiceConnection` | Turns a container into a `ConnectionDetails` bean (JDBC, R2DBC, Kafka, Redis, Mongo, RabbitMQ, OTLP, …) |
| `ConnectionDetails` | Connection settings that take precedence over `spring.datasource.*`-style properties |
| `@DynamicPropertySource` | The older, manual way: register properties from the container |
| `spring-boot-docker-compose` | Runs `compose.yaml` services on startup and creates connection details from them |

Boot 4 moved to Testcontainers 2.0: module artifacts are named `testcontainers-postgresql`, `testcontainers-kafka`, and so on, and container classes live in per-module packages such as `org.testcontainers.postgresql.PostgreSQLContainer`. Since Boot 3.4, `@DataJpaTest` detects a container database, so `@AutoConfigureTestDatabase(replace = NONE)` is no longer needed.

### Example

```kotlin title="build.gradle.kts (excerpt)"
dependencies {
    testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
    testImplementation("org.testcontainers:testcontainers-junit-jupiter")
    testImplementation("org.testcontainers:testcontainers-postgresql")
}
```

```java title="TestcontainersConfiguration.java"
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgres() {
        return new PostgreSQLContainer("postgres:17-alpine");
    }
}
```

```java title="ProductRepositoryIT.java"
@DataJpaTest
@Import(TestcontainersConfiguration.class)
class ProductRepositoryIT {

    @Autowired
    TestEntityManager em;

    @Autowired
    ProductRepository products;

    @Test
    void findsActiveProductsInCategory() {
        em.persist(Product.active("SKU-1", "Kettle", "kitchen"));
        em.persist(Product.inactive("SKU-2", "Toaster", "kitchen"));
        em.flush();
        em.clear();

        assertThat(products.findTop20ByCategoryAndActiveTrueOrderByCreatedAtDesc("kitchen"))
                .extracting(Product::getSku)
                .containsExactly("SKU-1");
    }
}
```

```java title="src/test/java/com/acme/shop/TestShopApplication.java"
public class TestShopApplication {

    public static void main(String[] args) {
        SpringApplication.from(ShopApplication::main)
                .with(TestcontainersConfiguration.class)
                .run(args);
    }
}
```

```yaml title="compose.yaml (the Docker Compose alternative for local runs)"
services:
  postgres:
    image: "postgres:17-alpine"
    environment:
      POSTGRES_DB: shop
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: secret
    ports:
      - "5432"
```

### Real-life scenario

A search query used PostgreSQL's `ILIKE` through a native query and a `jsonb` column for product attributes. The test suite ran on H2 in PostgreSQL compatibility mode, where the team had mocked around the `jsonb` parts, so CI stayed green while production returned a syntax error on the first deploy. They replaced H2 with a PostgreSQL container behind `@ServiceConnection`, ran the real Flyway migrations in tests, and found two more queries that only worked on H2. Test time went up by 20 seconds for the container start, once per run.

### Pitfalls

- Mixing `@DynamicPropertySource` and `@ServiceConnection` for the same service. Connection details win over properties, which confuses whoever reads the test later.
- Using a static `@Container` field with a cached Spring context. The container stops after the class while the context lives on.
- Pinning `latest` image tags. Tests change behaviour when the image updates; pin a major version.
- Forgetting that CI needs a Docker daemon (or a compatible remote environment). Fail with a clear message instead of skipping tests silently.
- Adding `spring-boot-docker-compose` as a normal dependency. Use `developmentOnly` so it never ships in the production jar.
