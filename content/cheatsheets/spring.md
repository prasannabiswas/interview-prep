| Topic | One-line answer |
| --- | --- |
| IoC container | The container creates, wires and manages beans; `ApplicationContext` adds eager singletons, events, `Environment` and post-processors over a bare `BeanFactory`. |
| Dependency injection | Constructor injection with `final` fields; `@Component` for your classes, `@Bean` for third-party ones; beans are singletons by default. |
| Ambiguous beans | `@Primary` wins a tie, `@Fallback` (6.2+) gives way, `@Qualifier` picks one; parameter-name matching is the last resort. |
| Injecting many beans | `List<T>` sorted by `@Order`, `Map<String, T>` keyed by bean name, `ObjectProvider<T>` for lazy or optional access. |
| Prototype in a singleton | Injected once, so shared; use `ObjectProvider.getObject()` or `@Lookup`; Spring never calls a prototype's destroy callbacks. |
| Request and session scope | `@RequestScope` and `@SessionScope` inject a CGLIB scoped proxy by default; they only work on the thread handling the request. |
| Bean lifecycle | Construct → inject → `Aware` → BPP before-init → `@PostConstruct`, `afterPropertiesSet`, `initMethod` → BPP after-init (proxies) → `@PreDestroy`. |
| BFPP vs BPP | `BeanFactoryPostProcessor` edits bean definitions once before beans exist (declare it `static`); `BeanPostProcessor` wraps or replaces each instance. |
| `@Configuration` vs lite | Full mode subclasses the class so inter-bean calls return the singleton; with `proxyBeanMethods = false` they are plain calls, so use parameters. |
| Circular dependencies | Forbidden by default since Boot 2.6; extract a third bean or use an event; `@Lazy` or `ObjectProvider` is only a stopgap. |
| Spring AOP | Proxy-based: advice runs only for calls through the proxy, so `this.method()`, `private` and `final` methods skip it. |
| JDK vs CGLIB proxies | JDK proxies implement the interfaces (core default if any exist); CGLIB subclasses the class (Boot's default); `@Proxyable` overrides per bean in 7.0. |
| `@Transactional` | Proxy-based, so self-invocation skips it; checked exceptions commit unless `rollbackFor`. |
| Propagation | `REQUIRED` joins, `REQUIRES_NEW` suspends and uses a second connection, `NESTED` is a savepoint, `MANDATORY` throws without one. |
| Isolation | Applied only when a new transaction starts; READ COMMITTED still allows non-repeatable reads, phantoms and lost updates (use `@Version`). |
| Application events | `@EventListener` runs synchronously inside the publisher's transaction; `@TransactionalEventListener` defaults to `AFTER_COMMIT`. |
| `@Async` | Proxy-based; Boot's `applicationTaskExecutor` has 8 core threads and an unbounded queue; `void` exceptions only reach `AsyncUncaughtExceptionHandler`. |
| `@Scheduled` | One scheduler thread by default, so a long job blocks the rest; every replica runs it unless you add a lock. |
| Cache abstraction | `@Cacheable` reads through, `@CachePut` updates, `@CacheEvict` removes; TTL lives in the provider; `sync = true` for hot keys. |
| MVC request flow | Filters → `DispatcherServlet` → `HandlerMapping` → interceptors → `HandlerAdapter` (argument resolvers, message converters) → exception resolvers. |
| Filter vs interceptor vs advice | Filter: every request, before MVC; interceptor: knows the handler method; `@ControllerAdvice`: maps exceptions thrown by handlers. |
| REST and validation | `@Valid @RequestBody` record DTO, `201` + `Location`, `@RestControllerAdvice` returning `ProblemDetail`. |
| MVC vs WebFlux vs virtual threads | Virtual threads make blocking I/O cheap with plain code; WebFlux for streaming and backpressure; add explicit limits either way. |
| HTTP clients | `RestClient` for blocking, `WebClient` for reactive, `@HttpExchange` interfaces with 7.0 service groups; `RestTemplate` is deprecated for removal. |
| Security filter chain | `DelegatingFilterProxy` → `FilterChainProxy` → first matching `SecurityFilterChain`; 401 means unauthenticated, 403 means not allowed. |
| Spring Security 7 DSL | Lambda DSL only: `and()` and `authorizeRequests` are removed, and `PathPatternRequestMatcher` replaces the Ant and MVC matchers. |
| JWT resource server | `issuer-uri` + `oauth2ResourceServer(o -> o.jwt(...))`; checks signature, `exp`, `nbf`, `iss`; set `audiences`; `SCOPE_` authorities by default. |
| Method security | `@EnableMethodSecurity` (Boot doesn't turn it on), `@PreAuthorize`/`@PostAuthorize`; a denial throws `AccessDeniedException`, which becomes 403. |
| Spring 7 baselines | Java 17+ (25 recommended), Jakarta EE 11, Jackson 3, JSpecify null-safety; `javax.*` annotations and `ListenableFuture` removed. |
| Spring 7 features | API versioning (`version = "1.2+"`), `@Retryable` and `@ConcurrencyLimit` in core, HTTP service groups, `BeanRegistrar`, `RestTestClient`. |
