---
id: spring-cache-abstraction
title: You added `@Cacheable` to a product lookup, but database load didn't drop, and once it did start working, prices stayed stale for hours. How does Spring's cache abstraction work, and what would you check?
alsoAsked: How do @Cacheable, @CachePut and @CacheEvict work, and what are their pitfalls?
followUps:
  - q: What does `@Cacheable(sync = true)` do, and what doesn't it solve?
    a: >-
      When many threads miss the same key at once, only one runs the method and the others wait for its result, which
      stops a cache stampede on a hot key after it expires. It only coordinates threads inside one JVM, so ten instances
      can still send ten queries. It also has limits: one cache only, no `unless`, and no other cache annotation on the
      same method.
  - q: An update evicts the cache entry, yet readers still sometimes see the old price. Why?
    a: >-
      A race with the transaction. The eviction can happen before the update commits, and a concurrent reader then
      misses, reads the old committed row and puts it back in the cache. Make cache writes happen after commit by
      wrapping the cache manager in `TransactionAwareCacheManagerProxy`, or by turning on the transaction-aware option
      of managers that support it, such as `RedisCacheManager`.
  - q: Where do you set the TTL?
    a: >-
      In the cache provider, because the annotations have no expiry attribute. For Caffeine, build the manager with
      `expireAfterWrite` and `maximumSize`, or in Boot set `spring.cache.caffeine.spec`. For Redis, use
      `RedisCacheConfiguration.entryTtl(...)` or Boot's `spring.cache.redis.time-to-live`, with per-cache overrides when
      different data goes stale at different speeds.
difficulty: medium
tags: [spring, caching, performance]
order: 13
answer: >-
  `@Cacheable` works through a proxy: on each call it builds a key, by default from the arguments, and looks it up in
  the named cache; on a hit it returns the stored value without running the method, and on a miss it runs the method
  and stores the result. It needs `@EnableCaching` and a `CacheManager`. If load didn't drop, I'd check for
  self-invocation or a non-public method, which the proxy never sees, and then the key: an argument without
  `equals`/`hashCode`, or one that changes every call, means every lookup misses. For staleness, I'd check that updates
  use `@CachePut`, which always runs the method and stores the new result, or `@CacheEvict` to remove entries, and that
  the provider has a TTL. The abstraction has no TTL setting at all: expiry and size limits live in Caffeine, Redis or
  whichever provider is behind it, and the fallback `ConcurrentMapCacheManager` has neither. For hot keys I add
  `sync = true` so only one thread per key loads the value.
---

### Definition

| Annotation | Runs the method | Effect on the cache |
| --- | --- | --- |
| `@Cacheable` | Only on a miss | Stores the result |
| `@CachePut` | Always | Stores the result, replacing the old entry |
| `@CacheEvict` | Always | Removes one key, or everything with `allEntries = true`; after the method by default, before it with `beforeInvocation = true` |
| `@Caching` | | Groups several of the above on one method |
| `@CacheConfig` | | Class-level defaults such as `cacheNames` |

| Default key (`SimpleKeyGenerator`) | Key |
| --- | --- |
| No arguments | `SimpleKey.EMPTY` |
| One argument | The argument itself |
| Several arguments | A `SimpleKey` holding all of them |

`condition` is checked before the call and can skip caching entirely; `unless` is checked after the call and can see `#result`. Methods returning `CompletableFuture`, `Mono` or `Flux` are supported: the value is cached when it arrives, and Caffeine needs `setAsyncCacheMode(true)` for that.

### Example

```java title="CacheConfig.java"
@Configuration
@EnableCaching
class CacheConfig {

    @Bean
    CaffeineCacheManager cacheManager() {
        var manager = new CaffeineCacheManager("products");
        manager.setCaffeine(Caffeine.newBuilder()
                .maximumSize(10_000)
                .expireAfterWrite(Duration.ofMinutes(10)));
        return manager;
    }
}
```

```java title="ProductCatalog.java"
@Service
public class ProductCatalog {
    private final ProductRepository products;

    public ProductCatalog(ProductRepository products) {
        this.products = products;
    }

    @Cacheable(cacheNames = "products", key = "#sku", sync = true)
    public ProductView find(String sku) {
        return products.findBySku(sku).map(ProductView::from).orElseThrow();
    }

    @Transactional
    @CachePut(cacheNames = "products", key = "#result.sku()")
    public ProductView changePrice(String sku, Money price) {
        Product product = products.findBySku(sku).orElseThrow();
        product.setPrice(price);
        return ProductView.from(product);
    }

    @Transactional
    @CacheEvict(cacheNames = "products", key = "#sku")
    public void delete(String sku) {
        products.deleteBySku(sku);
    }
}
```

`ProductView` is an immutable record, so the cached value can be shared safely. Caching JPA entities instead invites lazy-loading errors and accidental mutation of a shared object.

### Real-life scenario

A product search endpoint was cached with `@Cacheable("search")` on a method taking a `ProductQuery` class that had no `equals` or `hashCode`. Every request built a new query object, so every lookup missed, and because the app used the default `ConcurrentMapCacheManager` the map never evicted anything: heap grew until the service ran out of memory every few days. Turning `ProductQuery` into a record, which gives it value-based `equals` and `hashCode`, and switching to Caffeine with a size limit and a 10-minute TTL fixed both the hit rate and the leak.

### Pitfalls

- Self-invocation and non-public methods. The proxy never sees the call, so nothing is cached.
- No TTL or size limit. `ConcurrentMapCacheManager` keeps every entry forever.
- Keys built from objects without value-based `equals` and `hashCode`.
- Local caches on several instances. An eviction on one node leaves stale copies on the others; use a shared cache such as Redis or a short TTL.
- SpEL keys like `#sku` need parameter names at run time, so compile with `-parameters` (Boot's build plugins do this) or use `#p0`.
