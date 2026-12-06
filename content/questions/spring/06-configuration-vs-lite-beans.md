---
id: spring-configuration-vs-lite-beans
title: Two `@Bean` methods in a config class both call `dataSource()`. Do you end up with one connection pool or three, and what does `proxyBeanMethods = false` change?
alsoAsked: What is the difference between @Configuration and lite @Bean methods?
followUps:
  - q: Why do Spring Boot's own auto-configurations use `proxyBeanMethods = false`?
    a: >-
      They never call one `@Bean` method from another; they take dependencies as method parameters. So the CGLIB
      subclass would add nothing but cost: generating a class per configuration at startup, more memory, and more work
      for ahead-of-time processing and native images. `@AutoConfiguration` sets `proxyBeanMethods = false` for that
      reason.
  - q: Why are method parameters better than calling another `@Bean` method?
    a: >-
      They work the same in full and lite mode, they make each bean's dependencies visible in its signature, and they
      can receive beans from any configuration class, with `@Qualifier`, `ObjectProvider` or `Optional` when needed. An
      inter-bean call only works inside one full `@Configuration` class and depends on the proxy being there.
  - q: Can a `@Configuration` class be `final`, or have `private` `@Bean` methods?
    a: >-
      Not in full mode: CGLIB must subclass the class and override the `@Bean` methods, so Spring refuses to start and
      names the offending class or method. In lite mode, which includes `proxyBeanMethods = false`, nothing is
      subclassed, so a `final` class is fine.
difficulty: medium
tags: [spring, architecture]
order: 6
answer: >-
  With a normal `@Configuration` class you get one pool. `proxyBeanMethods` defaults to `true`, so Spring replaces the
  class with a CGLIB subclass at startup, and that subclass intercepts every call to a `@Bean` method: if the bean
  already exists in the container it returns that singleton instead of running the method again. With
  `proxyBeanMethods = false`, or with `@Bean` methods on a plain `@Component` (both called lite mode), there is no
  subclass, so `dataSource()` is an ordinary Java call. The two callers each get a brand-new pool that the container
  doesn't manage: no lifecycle callbacks, no proxies, never closed on shutdown. So I write config classes with
  dependencies as `@Bean` method parameters, which works in both modes, and then use `proxyBeanMethods = false` for a
  slightly faster startup with no generated subclass, which is what Boot's auto-configurations do.
---

### Definition

| | Full mode | Lite mode |
| --- | --- | --- |
| Declared as | `@Configuration` (default `proxyBeanMethods = true`) | `@Configuration(proxyBeanMethods = false)`, or `@Bean` methods on a `@Component` or plain class |
| CGLIB subclass of the config class | Yes | No |
| Calling another `@Bean` method | Returns the container's singleton | Runs the method again: a new, unmanaged object |
| Class can be `final`; `@Bean` methods can be `private` or `final` | No | Yes |
| Startup cost | One generated class per config class | None |

`static` `@Bean` methods are never intercepted, even in full mode. That is why they are used for `BeanFactoryPostProcessor` beans, which must be created without instantiating the configuration class.

### Example

```java title="DataConfig.java (inter-bean calls)"
@Configuration
public class DataConfig {

    @Bean
    HikariDataSource dataSource() {
        var dataSource = new HikariDataSource();
        dataSource.setJdbcUrl("jdbc:postgresql://db/shop");
        dataSource.setMaximumPoolSize(20);
        return dataSource;
    }

    @Bean
    JdbcClient jdbcClient() {
        return JdbcClient.create(dataSource());
    }

    @Bean
    DataSourceTransactionManager transactionManager() {
        return new DataSourceTransactionManager(dataSource());
    }
}
```

As written this creates one pool. Add `proxyBeanMethods = false` and it creates three: the managed bean, plus one for `jdbcClient` and one for `transactionManager`, so the client and the transaction manager don't even share a connection pool and transactions stop covering the client's queries.

```java title="DataConfig.java (parameters)"
@Configuration(proxyBeanMethods = false)
public class DataConfig {

    @Bean
    HikariDataSource dataSource(@Value("${shop.db.url}") String url) {
        var dataSource = new HikariDataSource();
        dataSource.setJdbcUrl(url);
        dataSource.setMaximumPoolSize(20);
        return dataSource;
    }

    @Bean
    JdbcClient jdbcClient(DataSource dataSource) {
        return JdbcClient.create(dataSource);
    }

    @Bean
    DataSourceTransactionManager transactionManager(DataSource dataSource) {
        return new DataSourceTransactionManager(dataSource);
    }
}
```

Each bean names what it needs, the container injects the single `DataSource`, and the class behaves the same whatever `proxyBeanMethods` says.

### Real-life scenario

After a startup-tuning pass set `proxyBeanMethods = false` on every configuration class, the database team reported each instance holding 60 connections with a pool size of 20. One config class still used inter-bean calls, so it now built three Hikari pools, two of them unmanaged and never closed on shutdown. Worse, writes through `JdbcClient` were no longer part of the service's transactions because they used a different pool. Rewriting the class with method parameters fixed both problems.

### Pitfalls

- Moving `@Bean` methods into a `@Component` class and keeping the inter-bean calls. That is lite mode, so every call creates a new object.
- Turning off `proxyBeanMethods` without checking for inter-bean calls first.
- Assuming `proxyBeanMethods` affects the beans themselves. It only controls whether the configuration class is subclassed; `@Transactional` and other proxies on the beans are unaffected.
