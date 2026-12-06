---
id: spring-bean-lifecycle
title: A `@PostConstruct` method calls a `@Transactional` method on the same bean, and no transaction starts. Walk me through the bean lifecycle and explain why.
alsoAsked: Explain the Spring bean lifecycle, and the difference between BeanFactoryPostProcessor and BeanPostProcessor.
followUps:
  - q: Why should a `@Bean` method that returns a `BeanFactoryPostProcessor` be `static`?
    a: >-
      Factory post-processors must run before any ordinary bean exists. If the `@Bean` method is an instance method,
      Spring has to create the `@Configuration` class early just to call it, before the processors that handle
      `@Autowired` and `@Value` are ready, so those fields on the configuration class stay empty. A `static` method can
      be called without creating the class, and Spring logs a warning when it finds the non-static form.
  - q: What does the startup log line "Bean 'x' is not eligible for getting processed by all BeanPostProcessors" mean?
    a: >-
      Bean `x` was created while the post-processors themselves were still being created, usually because a
      `BeanPostProcessor` depends on it directly or through a chain. The processors registered later, including the one
      that creates AOP proxies, never see it, so `x` silently loses `@Transactional`, `@Async` and `@Cacheable`. Keep
      post-processors free of business dependencies, or inject them lazily with `ObjectProvider` or `@Lazy`.
  - q: Where should startup work go that needs the whole application ready, such as warming a cache?
    a: >-
      In an `ApplicationReadyEvent` listener or an `ApplicationRunner` in Boot, or a `SmartInitializingSingleton` in
      plain Spring. All proxies exist by then and the work runs through them. Use `SmartLifecycle` for components that
      need ordered start and stop, such as message consumers that must stop before the connection pool closes.
difficulty: medium
tags: [spring, architecture]
order: 5
answer: >-
  For each bean Spring instantiates it through the constructor, populates field and setter injection, calls the
  `Aware` callbacks such as `BeanNameAware` and `ApplicationContextAware`, and then runs every `BeanPostProcessor`
  before initialisation. Then come the init callbacks in order: `@PostConstruct`, `afterPropertiesSet()`, and a custom
  `initMethod`. Finally every `BeanPostProcessor` runs again after initialisation, and that is where the auto-proxy
  creator wraps the bean in the proxy that applies `@Transactional`, `@Async` or `@Cacheable`. So inside
  `@PostConstruct` the proxy doesn't exist yet, and the call goes through `this` anyway, so no transaction starts. On
  shutdown it runs `@PreDestroy`, `destroy()` and the destroy method, for singletons only. A `BeanFactoryPostProcessor`
  is a different thing: it runs once, before any ordinary bean is created, and edits bean definitions, for example to
  resolve `${...}` placeholders. A `BeanPostProcessor` runs for every bean instance and can replace it.
---

### Definition

| Step | What happens | Hook |
| --- | --- | --- |
| 1 | Bean definitions are loaded and edited | `BeanFactoryPostProcessor` (once, on metadata) |
| 2 | Instantiate | Constructor, with constructor injection |
| 3 | Populate | Field and setter `@Autowired`, `@Value` |
| 4 | Aware callbacks | `BeanNameAware`, `BeanFactoryAware`, `ApplicationContextAware`, … |
| 5 | Before init | `BeanPostProcessor.postProcessBeforeInitialization` |
| 6 | Init | `@PostConstruct`, then `InitializingBean.afterPropertiesSet()`, then `@Bean(initMethod = ...)` |
| 7 | After init | `BeanPostProcessor.postProcessAfterInitialization`, where AOP proxies are created |
| 8 | All singletons ready | `SmartInitializingSingleton`, `SmartLifecycle.start()`, `ContextRefreshedEvent` |
| 9 | Shutdown | `SmartLifecycle.stop()`, then `@PreDestroy`, `DisposableBean.destroy()`, `@Bean(destroyMethod = ...)` |

| | `BeanFactoryPostProcessor` | `BeanPostProcessor` |
| --- | --- | --- |
| Works on | Bean definitions (metadata) | Bean instances |
| Runs | Once, before ordinary beans are created | Twice per bean, around its init callbacks |
| Typical examples | `PropertySourcesPlaceholderConfigurer`, `ConfigurationClassPostProcessor` | `AutowiredAnnotationBeanPostProcessor`, the AOP auto-proxy creator |
| Can replace the bean | No | Yes, by returning a different object, such as a proxy |

A `@Bean` method with no `destroyMethod` still gets a public `close()` or `shutdown()` method called on shutdown, because the default is to infer it.

### Example

```java title="PriceCache.java (bug)"
@Service
public class PriceCache {
    private final PriceRepository prices;
    private final Map<String, Money> bySku = new ConcurrentHashMap<>();

    public PriceCache(PriceRepository prices) {
        this.prices = prices;
    }

    @PostConstruct
    void warmUp() {
        reload();
    }

    @Transactional(readOnly = true)
    public void reload() {
        try (Stream<Price> all = prices.streamAll()) {
            all.forEach(price -> bySku.put(price.sku(), price.amount()));
        }
    }
}
```

`PriceRepository.streamAll()` is a Spring Data JPA `@Query` method that returns `Stream<Price>`. Spring Data refuses to run a streaming query without a surrounding transaction, so startup fails with `InvalidDataAccessApiUsageException`. Move the warm-up to a separate bean that calls through the proxy once the application is ready:

```java title="PriceCacheWarmer.java"
@Component
class PriceCacheWarmer {
    private final PriceCache cache;

    PriceCacheWarmer(PriceCache cache) {
        this.cache = cache;
    }

    @EventListener(ApplicationReadyEvent.class)
    void warmUp() {
        cache.reload();
    }
}
```

A `BeanPostProcessor` sees every bean. This one reports slow init callbacks:

```java title="SlowInitReporter.java"
@Component
class SlowInitReporter implements BeanPostProcessor {
    private static final Logger log = LoggerFactory.getLogger(SlowInitReporter.class);
    private final Map<String, Long> started = new ConcurrentHashMap<>();

    @Override
    public Object postProcessBeforeInitialization(Object bean, String name) {
        started.put(name, System.nanoTime());
        return bean;
    }

    @Override
    public Object postProcessAfterInitialization(Object bean, String name) {
        Long start = started.remove(name);
        if (start != null && System.nanoTime() - start > 500_000_000L) {
            log.warn("Bean {} took over 500 ms to initialise", name);
        }
        return bean;
    }
}
```

### Real-life scenario

A team wrote a `BeanPostProcessor` that injected `AuditService` so it could register every bean that carried an `@Audited` annotation. To create the post-processor, Spring had to create `AuditService` and its repository first, before the auto-proxy creator was registered, so `AuditService` never got its transactional proxy. Audit rows were written outside any transaction, and the only clue was an INFO line saying the bean was "not eligible for getting processed by all BeanPostProcessors". Injecting `ObjectProvider<AuditService>` and resolving it only when the first audited call happened fixed it.

### Pitfalls

- Calling proxied methods (`@Transactional`, `@Async`, `@Cacheable`) from `@PostConstruct`. The proxy is created after it runs.
- Heavy work in `@PostConstruct`, such as remote calls. It slows startup, and a failure stops the whole context.
- Business dependencies in a `BeanPostProcessor` or `BeanFactoryPostProcessor`. Those beans are created too early to be proxied.
- Expecting `@PreDestroy` on prototype beans. The container does not track them after creation.
