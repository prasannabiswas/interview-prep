---
id: spring-boot-testing-slices
title: Your test suite takes 25 minutes and the logs show the Spring context starting 60 times. How do you choose between `@SpringBootTest` and test slices, and how do you get context caching working again?
alsoAsked: What is the difference between @SpringBootTest, @WebMvcTest and @DataJpaTest, and what replaced @MockBean?
followUps:
  - q: Why does sprinkling `@MockitoBean` across test classes slow the build?
    a: >-
      The set of overridden beans is part of the context cache key. A class that mocks `PaymentClient` and another that
      mocks `PaymentClient` and `Clock` get two separate contexts. Declare the shared overrides once, at type level on a
      base class or a custom annotation such as `@MockitoBean(types = {PaymentClient.class, Clock.class})`, so classes
      share one key. Unlike the old `@MockBean`, `@MockitoBean` can't be declared inside a `@Configuration` class.
  - q: When do you still want a full `@SpringBootTest`?
    a: >-
      For wiring that slices can't see: the security filter chain, controller, JSON mapping and a real database in one
      flow, transaction boundaries across services, configuration binding and startup failures. Use
      `webEnvironment = RANDOM_PORT` with `@AutoConfigureRestTestClient` for real HTTP calls; Boot 4.2 deprecates
      `TestRestTemplate` in favour of `RestTestClient`. Keep these tests few and give them all the same configuration.
  - q: What can `@DataJpaTest` hide because of its transactions?
    a: >-
      Each test runs in a transaction that rolls back at the end, and Hibernate may never flush. Constraint violations,
      missing columns and lazy-loading problems then never reach the database. Call `flush()` and `clear()` on
      `TestEntityManager` before asserting so the test reads from the database, and run against the real database
      engine with Testcontainers rather than H2.
difficulty: medium
tags: [spring, testing, performance]
order: 11
answer: >-
  `@SpringBootTest` starts the whole application context, every bean and auto-configuration, so it suits a handful of
  end-to-end tests. Slices start one layer: `@WebMvcTest(OrderController.class)` loads MVC infrastructure, that
  controller and a `MockMvcTester`, and `@DataJpaTest` loads JPA and repositories in a transaction that rolls back after
  each test. Collaborators outside the slice are replaced with
  `@MockitoBean` from Spring Framework; Boot's `@MockBean` was deprecated in 3.4 and removed in 4.0. Spring caches
  contexts between test classes, keyed by the whole configuration: profiles, properties, imports and the set of mocked
  beans. Sixty startups usually means sixty slightly different combinations plus some `@DirtiesContext`. The fix is to
  standardise on a few shared annotations with the same mocks and properties, drop `@DirtiesContext` unless a test
  really breaks the context, and move pure logic tests to plain JUnit with no Spring at all.
---

### Definition

| Annotation | Loads | Typical use |
| --- | --- | --- |
| `@SpringBootTest` | Everything; a real server with `webEnvironment = RANDOM_PORT` | A few end-to-end flows |
| `@WebMvcTest` | MVC, controllers, advice, filters, Jackson | Request mapping, validation, error responses |
| `@DataJpaTest` | JPA, repositories, `TestEntityManager`; transactional with rollback | Queries and mappings |
| `@JsonTest` | Jackson mappers and `JacksonTester` | JSON contracts |
| `@RestClientTest` | `RestClient.Builder` with a mock server | HTTP client code |
| Plain JUnit | Nothing | Domain logic, mappers, validators |

Boot 4 testing changes:

| Change | What to do |
| --- | --- |
| `@MockBean`, `@SpyBean` removed | Use `@MockitoBean`, `@MockitoSpyBean` (Spring Framework 6.2+) |
| Test starters split per module | Depend on `spring-boot-starter-webmvc-test`, `spring-boot-starter-data-jpa-test`, … |
| `@SpringBootTest` no longer sets up MockMvc | Add `@AutoConfigureMockMvc` |
| Slice annotations moved packages | For example `org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest` |

### Example

```java title="OrderControllerTest.java"
@WebMvcTest(OrderController.class)
class OrderControllerTest {

    @Autowired
    MockMvcTester mvc;

    @MockitoBean
    OrderQueryService orders;

    @Test
    void returnsOrderDetails() {
        given(orders.details(42L)).willReturn(new OrderDetails(42L, "Asha", List.of()));

        assertThat(mvc.get().uri("/orders/42"))
                .hasStatusOk()
                .bodyJson().extractingPath("$.customerName").isEqualTo("Asha");
    }

    @Test
    void returns404WhenOrderIsMissing() {
        given(orders.details(7L)).willThrow(new OrderNotFoundException(7L));

        assertThat(mvc.get().uri("/orders/7")).hasStatus(HttpStatus.NOT_FOUND);
    }
}
```

One annotation for every integration test means one cached context for all of them:

```java title="IntegrationTest.java"
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
@MockitoBean(types = {PaymentClient.class, SmsGateway.class})
public @interface IntegrationTest {
}
```

```yaml title="src/test/resources/application-test.yml"
logging:
  level:
    org.springframework.test.context.cache: debug
```

The debug log prints cache statistics (size, hits, misses) each time a context is loaded, which shows how many distinct contexts the suite builds.

### Real-life scenario

A 1,400-test suite took 25 minutes. The context cache log showed 61 contexts: 38 test classes had their own mix of `@MockBean` fields, 9 used `@DirtiesContext` "to be safe", and several set unique `@TestPropertySource` values. During the Boot 4 upgrade the team replaced `@MockBean` with `@MockitoBean`, grouped the overrides into one `@IntegrationTest` annotation, turned controller tests into `@WebMvcTest` slices, and rewrote validation tests as plain JUnit. The suite dropped to 7 contexts and 6 minutes.

### Pitfalls

- Using `@SpringBootTest` for everything, including tests of a single mapper.
- Reaching for `@DirtiesContext` to fix test pollution. Clean up the shared state (database rows, caches) instead.
- Giving each test class its own `properties = …`. Every unique value is a new context.
- Mocking the class under test's own repository in a `@DataJpaTest`. The point of the slice is to hit the database.
- Testing JPA queries against H2 when production runs PostgreSQL. Dialect differences hide real bugs.
