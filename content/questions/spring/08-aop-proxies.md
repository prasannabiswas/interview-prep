---
id: spring-aop-proxies
title: Your `@Timed` logging aspect fires when a controller calls the service, but not when the service calls its own method. Explain how Spring AOP works and where it stops.
alsoAsked: How does Spring AOP work, and what is the difference between JDK dynamic proxies and CGLIB proxies?
followUps:
  - q: When does Spring use a JDK dynamic proxy and when CGLIB, and what breaks with each?
    a: >-
      Core Spring uses a JDK proxy when the bean implements at least one interface, and CGLIB otherwise. Spring Boot
      switches the default to CGLIB (`spring.aop.proxy-target-class=true`). A JDK proxy only implements the interfaces,
      so injecting the concrete class fails with `BeanNotOfRequiredTypeException`, and methods not on an interface are
      never advised. A CGLIB proxy is a subclass, so `final` classes cannot be proxied and `final` or `private`
      methods are silently not advised. Since Spring 7.0, `@Proxyable(INTERFACES)` or `@Proxyable(TARGET_CLASS)` on a
      bean overrides the global default for that bean.
  - q: How do you fix self-invocation?
    a: >-
      Best: move the advised method to another bean and call it through that bean's proxy. Next best: inject the
      bean's own proxy (self-injection, typically through `@Lazy` or `ObjectProvider`) and call through that. The Spring
      docs discourage `AopContext.currentProxy()`, which needs `exposeProxy = true` and ties the code to Spring AOP.
      AspectJ compile-time or load-time weaving avoids the problem entirely because the advice is woven into the class's
      bytecode, so internal and even `private` calls are advised.
  - q: Several aspects match the same method. In what order do they run?
    a: >-
      Set it with `@Order` (or `Ordered`) on the aspect class: the lowest value has the highest precedence, so it runs
      first on the way in and last on the way out, as the outermost layer. Without an order the sequence is undefined.
      Framework advice follows the same rule, for example Spring 7's `@Retryable` sits outside `@Transactional` by
      default, so each retry attempt gets a fresh transaction.
difficulty: hard
tags: [spring, architecture, senior]
order: 8
answer: >-
  Spring AOP is proxy-based. At startup an auto-proxy creator, which is a `BeanPostProcessor`, checks every bean
  against the pointcuts of the registered advisors; when one matches, it wraps the bean in a proxy, and the container
  injects that proxy everywhere instead of the raw object. A call through the proxy runs the advice chain and then the
  real method. A call from inside the bean, `this.method()`, goes straight to the target and skips all advice, which
  is exactly why the aspect doesn't fire, and the same rule explains the `@Transactional`, `@Async` and `@Cacheable`
  surprises. A JDK dynamic proxy implements the bean's interfaces, while a CGLIB proxy is a generated subclass, so
  CGLIB cannot advise `final` or `private` methods. Advice can be `@Before`, `@AfterReturning`, `@AfterThrowing`,
  `@After` or `@Around`, and pointcuts select join points with expressions such as `execution(...)`, `within(...)` or
  `@annotation(...)`. If I really need internal calls advised I either restructure into two beans or switch to AspectJ
  weaving.
---

### Definition

| Advice | Runs | Notes |
| --- | --- | --- |
| `@Before` | Before the method | Can stop the call only by throwing |
| `@AfterReturning` | After a normal return | Can read the return value |
| `@AfterThrowing` | After an exception | Can read the exception, cannot swallow it |
| `@After` | Always, like `finally` | |
| `@Around` | Around the call | Must call `proceed()`; can change arguments, the result or the exception |

| Pointcut designator | Matches |
| --- | --- |
| `execution(* com.shop..*Service.*(..))` | Method signatures |
| `within(com.shop.orders..*)` | Every method of types in a package |
| `@annotation(com.shop.Timed)` | Methods carrying an annotation |
| `@within(org.springframework.stereotype.Service)` | Methods of types carrying an annotation |
| `bean(*Service)` | Beans by name (Spring AOP only) |

| | JDK dynamic proxy | CGLIB proxy |
| --- | --- | --- |
| How | Implements the bean's interfaces | Generated subclass of the bean class |
| Used when | Core default if the bean has interfaces | No interfaces, Boot's default, or `proxyTargetClass = true` |
| Advises | Interface methods only | Non-`final`, non-`private` methods |
| Inject by concrete class | Fails | Works |

Spring AOP intercepts method calls on beans only. AspectJ weaving can also advise field access, constructors, `private` methods, internal calls and objects created with `new`. `@Transactional`, `@Async` and `@Cacheable` use Spring's own proxy machinery; you only need AspectJ on the classpath to write `@Aspect` classes, which in Spring Boot 4 comes from `spring-boot-starter-aspectj` (renamed from `spring-boot-starter-aop`).

### Example

```java title="Timed.java"
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Timed {}
```

```java title="TimingAspect.java"
@Aspect
@Component
public class TimingAspect {
    private static final Logger log = LoggerFactory.getLogger(TimingAspect.class);

    @Around("@annotation(timed)")
    public Object time(ProceedingJoinPoint call, Timed timed) throws Throwable {
        long start = System.nanoTime();
        try {
            return call.proceed();
        } finally {
            log.info("{} took {} ms", call.getSignature().toShortString(), (System.nanoTime() - start) / 1_000_000);
        }
    }
}
```

```java title="ReportService.java"
@Service
public class ReportService {

    public Report monthly(YearMonth month) {
        return build(month);
    }

    @Timed
    public Report build(YearMonth month) {
        return new Report(month);
    }
}
```

A controller calling `reportService.build(...)` is timed. A controller calling `monthly(...)` is not, because `monthly` calls `build` through `this`, which is the raw object behind the proxy.

### Real-life scenario

A team annotated a service's internal `chargeCard()` method with `@Timed` and `@Retryable`, both called from the public `checkout()` on the same class. Dashboards showed no timings and card declines were never retried. Both annotations were silently ignored because of self-invocation. They moved `chargeCard()` into a `CardCharger` bean, and both started working without any other change.

### Pitfalls

- Expecting advice on `private`, `final` or `static` methods, or on calls through `this`.
- An `@Around` advice that forgets to return `proceed()`'s result. The caller gets `null`.
- Pointcuts that are too broad, such as `execution(* *(..))`, which proxy framework beans too and slow everything down.
- Injecting the implementation class when the bean is proxied with JDK proxies, which happens in plain Spring when the class implements an interface.
