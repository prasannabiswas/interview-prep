| Topic | One-line answer |
| --- | --- |
| Boot vs plain Spring | Same Framework at run time; Boot adds starters, a version BOM, auto-configuration, an embedded server and an executable jar. |
| Auto-configuration | Starters bring the jars; `@Conditional*` classes in `AutoConfiguration.imports` create beans and back off when you define your own. |
| Property precedence | Defaults < `@PropertySource` < config files < env vars < system properties < `SPRING_APPLICATION_JSON` < command line < test properties. |
| Typed configuration | `@ConfigurationProperties` records with `@Validated` fail startup on bad values; profile groups bundle profiles; `configtree:` imports mounted secrets. |
| Startup order | Environment → refresh (beans, `@PostConstruct`, web server) → `ApplicationStartedEvent` → runners → `ApplicationReadyEvent` → readiness `ACCEPTING_TRAFFIC`. |
| Startup tasks | Work that must finish before traffic goes in an `ApplicationRunner`; `CommandLineRunner` only differs by taking raw `String[]` args. |
| Repository queries | Derived names for one to three fixed conditions, `@Query` for joins and aggregates, Specifications for optional filters. |
| Projections and paging | Return DTO records for reads; `Slice` skips the count query; `Window` with `ScrollPosition` gives keyset scrolling. |
| N+1 | Fix with `JOIN FETCH`, `@EntityGraph`, batch fetching or DTO projections. |
| Open-in-view | On by default; set `spring.jpa.open-in-view=false`, fetch inside the service and return DTOs, never entities. |
| Entity `equals`/`hashCode` | Business key, or id in `equals` with a constant `hashCode`; never every field or Lombok `@Data`. |
| Optimistic locking | `@Version` adds `where version = ?`; a stale write throws `ObjectOptimisticLockingFailureException`: 409 for users, retry outside the transaction for jobs. |
| Pessimistic locking | `@Lock(PESSIMISTIC_WRITE)` issues `select … for update`; keep transactions short with a lock timeout; use a conditional `update` for counters. |
| Schema migrations | `ddl-auto=validate` or `none` in production, Flyway or Liquibase scripts, and `spring-boot-starter-flyway` in Boot 4. |
| Zero-downtime schema change | Expand and contract: add, dual-write, backfill, switch reads, drop later; each step must work with the release still running. |
| HikariCP | Defaults are 10 connections and a 30 s `connection-timeout`; size from database capacity, fail fast, turn on leak detection. |
| Pool exhaustion | Active = max with pending > 0; usually slow queries or remote calls inside `@Transactional`, rarely a pool that's too small. |
| Test slices | `@WebMvcTest`, `@DataJpaTest`, `@JsonTest` load one layer; keep `@SpringBootTest` for a few end-to-end tests. |
| Mocks and context caching | `@MockitoBean` replaced `@MockBean` (removed in 4.0); every unique mock set or property creates another cached context. |
| Testcontainers | `@ServiceConnection` on a container bean creates `ConnectionDetails`, so no `@DynamicPropertySource` plumbing. |
| Liveness vs readiness | Liveness failure restarts the pod, readiness failure stops traffic; keep shared dependencies out of liveness. |
| Actuator exposure | Only `health` is exposed over HTTP by default; use a management port, expose little, secure the rest with `EndpointRequest`. |
| Observability | Micrometer metrics, `spring-boot-starter-opentelemetry` for OTLP traces, trace ids in structured JSON logs; sampling defaults to 10%. |
| Kafka reliability | Outbox for publishing, idempotent consumers, `DefaultErrorHandler` with a dead-letter topic, and the aggregate id as the key. |
| Container images | Layered jar (`-Djarmode=tools extract --layers`) or `bootBuildImage`; size the heap with `-XX:MaxRAMPercentage`. |
| Graceful shutdown | On by default since 3.4; add a `preStop` sleep and keep the grace period above sleep + `timeout-per-shutdown-phase`. |
| Native image vs AOT cache | Native: millisecond startup, closed world, conditions fixed at build; JVM + AOT cache (Java 25+): faster startup, no restrictions. |
| Virtual threads | `spring.threads.virtual.enabled=true` lifts thread limits, not database limits; add explicit concurrency limits; `synchronized` pinning fixed in JDK 24. |
| Slow endpoint | Scope with metrics → trace one request → pools and GC → SQL logs and `EXPLAIN` → thread dumps and JFR; don't restart first. |
| Boot 3 → 4 | Modular starters, Jackson 3 `JsonMapper`, Jakarta EE 11, no Undertow or `@MockBean`; go via the latest 3.5 and the properties migrator. |
