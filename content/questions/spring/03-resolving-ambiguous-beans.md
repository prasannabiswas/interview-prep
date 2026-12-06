---
id: spring-resolving-ambiguous-beans
title: You add a second `PaymentGateway` implementation and startup fails with `NoUniqueBeanDefinitionException`. What are your options, and when would you use each?
alsoAsked: How do @Primary, @Qualifier and @Fallback differ, and how do you inject all beans of a type?
followUps:
  - q: How is `@Fallback` different from `@Primary`?
    a: >-
      `@Primary` means "choose me when there is a tie". `@Fallback`, added in Spring Framework 6.2, means "choose me
      only if no other candidate is left". It suits a library or shared configuration that provides a default bean but
      wants any bean the application defines to win, without forcing the application to mark its own bean `@Primary`.
      Both only affect single injection points; `List`, `Map` and `ObjectProvider` streams still contain every bean.
  - q: In what order does an injected `List<PaymentGateway>` hold the beans?
    a: >-
      Sorted by `@Order` or the `Ordered` interface, lowest value first, with unordered beans at the end. `@Order` can go
      on the class or on a `@Bean` method. It only sorts collections and ordered streams; it never picks a winner for a
      single `PaymentGateway` parameter.
  - q: How do you choose the implementation at run time, for example per country?
    a: >-
      Inject `List<PaymentGateway>` and build a lookup keyed by something the beans expose, such as a `provider()` or
      `supports(country)` method. That is the strategy pattern, and adding a provider becomes adding a bean. An injected
      `Map<String, PaymentGateway>` works too, but its keys are bean names, so a class rename can silently change them.
difficulty: medium
tags: [spring, architecture]
order: 3
answer: >-
  Spring resolves a single injection point by type, so two candidates is an error unless something narrows it down.
  If one implementation is the normal choice, I mark it `@Primary`. If a default bean, for example in a shared library,
  should give way to anything the application defines, I mark it `@Fallback` (Spring 6.2+). If particular callers need
  a particular implementation, I put `@Qualifier("stripe")` at the injection point, or a custom qualifier annotation to
  avoid string names. As a last resort Spring matches the parameter name to a bean name, which works but breaks quietly
  on a rename. When the caller needs every implementation, as in a strategy or a chain, I inject
  `List<PaymentGateway>`, sorted by `@Order`, or `Map<String, PaymentGateway>` keyed by bean name. `ObjectProvider` adds
  lazy and optional access with `getIfAvailable`, `getIfUnique` and `orderedStream`.
---

### Definition

| Tool | Where it goes | Effect |
| --- | --- | --- |
| `@Primary` | The bean | Wins a tie at single injection points |
| `@Fallback` (6.2+) | The bean | Used only if no non-fallback candidate remains |
| `@Bean(defaultCandidate = false)` (6.2+) | A `@Bean` method | Never injected by type alone; only when asked for by qualifier or name |
| `@Qualifier("stripe")` | The injection point (and optionally the bean) | Restricts candidates to that qualifier or bean name |
| Custom qualifier annotation | Both | Type-safe `@Qualifier`, such as `@Gateway(STRIPE)` |
| Parameter or field name | The injection point | Matched against bean names when nothing else decides; needs the `-parameters` compiler flag since 6.1 |
| `List<T>`, `T[]` | The injection point | Every matching bean, sorted by `@Order`/`Ordered` |
| `Map<String, T>` | The injection point | Every matching bean, keyed by bean name |
| `ObjectProvider<T>` | The injection point | Lazy lookup: `getObject`, `getIfAvailable`, `getIfUnique`, `orderedStream` |

For a single injection point Spring filters by type, then by qualifier, then applies `@Primary` and `@Fallback`, and only then tries the parameter name.

### Example

```java title="PaymentGateway.java"
public interface PaymentGateway {
    String provider();
    Receipt charge(Money amount);
}
```

```java title="FraudCheckingGateway.java"
@Component
@Primary
class FraudCheckingGateway implements PaymentGateway {
    private final PaymentGateway delegate;
    private final FraudService fraud;

    FraudCheckingGateway(@Qualifier("razorpayGateway") PaymentGateway delegate, FraudService fraud) {
        this.delegate = delegate;
        this.fraud = fraud;
    }

    public String provider() {
        return delegate.provider();
    }

    public Receipt charge(Money amount) {
        fraud.check(amount);
        return delegate.charge(amount);
    }
}
```

Any constructor asking for one `PaymentGateway` gets the fraud-checking decorator, and the decorator asks for the real Razorpay bean by name.

If instead the caller picks the provider per request, inject them all:

```java title="PaymentRouter.java"
@Service
public class PaymentRouter {
    private final Map<String, PaymentGateway> byProvider;

    public PaymentRouter(List<PaymentGateway> gateways) {
        this.byProvider = gateways.stream()
                .collect(Collectors.toMap(PaymentGateway::provider, Function.identity()));
    }

    public Receipt charge(String provider, Money amount) {
        PaymentGateway gateway = byProvider.get(provider);
        if (gateway == null) {
            throw new IllegalArgumentException("Unknown provider " + provider);
        }
        return gateway.charge(amount);
    }
}
```

`toMap` throws on a duplicate key, so two beans claiming the same provider fail at startup instead of one silently winning.

```java title="NotifierDefaults.java"
@Configuration
class NotifierDefaults {

    @Bean
    @Fallback
    Notifier logNotifier() {
        return new LogNotifier();
    }
}
```

A shared module can ship this default. A service that defines its own `SmsNotifier` bean gets that one injected, with no `@Primary` needed.

### Real-life scenario

A team added a fraud-checking decorator that also implemented `PaymentGateway`, so it could wrap the real gateway. Startup failed with `NoUniqueBeanDefinitionException` at 14 injection points. Marking the decorator `@Primary`, and having it ask for its delegate with `@Qualifier`, fixed all 14 without touching a single caller. That only worked because callers depended on the interface, not on `RazorpayGateway`.

### Pitfalls

- Two `@Primary` beans of the same type. Startup fails again with the same exception.
- Relying on parameter-name matching. Renaming a variable changes which bean you get, or breaks startup.
- Lombok's `@RequiredArgsConstructor` does not copy a `@Qualifier` from a field to the generated constructor unless `lombok.copyableAnnotations` is configured, so the qualifier is silently ignored.
- Expecting `@Order` to choose a bean for a single injection point. It only sorts collections.
