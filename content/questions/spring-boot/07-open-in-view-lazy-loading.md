---
id: spring-boot-open-in-view-lazy-loading
title: You set `spring.jpa.open-in-view=false` and a third of your endpoints start throwing `LazyInitializationException`. Why, and how do you fix them properly?
alsoAsked: What is open-in-view, why should entities not be returned from controllers, and how should entity equals/hashCode be written?
followUps:
  - q: Would putting `@Transactional` on the controller method fix it?
    a: >-
      Not for JSON responses. The message converter writes the response body after the controller method has returned,
      so the transaction is already over when Jackson touches the lazy association. It also moves transaction
      boundaries into the web layer. Keep the transaction in the service and return a fully built DTO.
  - q: Why does a `hashCode` based on a generated id break a `HashSet`?
    a: >-
      A new entity has a `null` id when you add it to the set. After `persist` the id is assigned, the hash code changes,
      and the set now looks in the wrong bucket: `contains` returns `false` and `remove` silently does nothing. A
      constant hash code with id-based `equals` avoids this. Every entity lands in one bucket, which is fine for the
      small collections that associations usually hold.
  - q: What about `hibernate.enable_lazy_load_no_trans=true`?
    a: >-
      Avoid it. Every lazy access outside a transaction opens a temporary session, connection and transaction, so N+1
      queries come back invisibly and each one may read a different snapshot of the data. It hides the design problem
      that the error was pointing at.
difficulty: medium
tags: [spring, databases]
order: 7
answer: >-
  Open-in-view is on by default in Spring Boot web apps, with a startup warning. It registers an interceptor that keeps
  the JPA persistence context open for the whole request, so lazy associations touched in the controller or by Jackson
  still load: outside any transaction, one query each, and with a database connection in use for longer than the
  service call. Turning it off exposes every place that relied on it. The service method returns, the persistence
  context closes, and the first touch of an uninitialised proxy throws `LazyInitializationException`. The fix is not to
  turn it back on or switch to `EAGER`. Each use case should load what it needs inside the transactional service, with
  a fetch join or `@EntityGraph`, and map to a DTO record before returning. Controllers then return DTOs, which stops
  Jackson from walking associations and decouples the API from the schema. Entity `equals` and `hashCode` should use a
  business key or the id with a constant hash code, never every field or Lombok's `@Data`.
---

### Definition

| Term | Meaning |
| --- | --- |
| Open-in-view (OIV) | `OpenEntityManagerInViewInterceptor` binds one `EntityManager` to the request thread until the response is written |
| Lazy association | A proxy or uninitialised collection that queries the database on first access |
| `LazyInitializationException` | Thrown when a lazy proxy is touched after its persistence context closed |
| DTO | A plain object, usually a record, shaped for one response |

| Approach to `equals`/`hashCode` | Verdict |
| --- | --- |
| All fields (Lombok `@Data`, `@EqualsAndHashCode`) | Breaks: touches lazy fields, recurses on bidirectional links, changes after updates |
| Generated id in both | Breaks sets: the hash changes when the id is assigned |
| Natural business key (ISBN, SKU, email) | Best when one exists and never changes |
| Id in `equals`, constant `hashCode` | Safe default for surrogate keys |

### Example

```yaml title="application.yml"
spring:
  jpa:
    open-in-view: false
```

```java title="Product.java"
@Entity
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE)
    private Long id;

    @NaturalId
    private String sku;

    private String name;

    public Long getId() {
        return id;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Product other)) return false;
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Product.class.hashCode();
    }
}
```

`instanceof` and `other.getId()` matter: a Hibernate proxy is a subclass whose fields are empty until initialised, so reading `other.id` directly would see `null`. `Product.class.hashCode()` rather than `getClass().hashCode()` keeps a proxy and the real object in the same bucket.

```java title="OrderRepository.java"
public interface OrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @EntityGraph(attributePaths = {"customer", "lines", "lines.product"})
    Optional<PurchaseOrder> findWithDetailsById(Long id);
}
```

```java title="OrderDetails.java"
public record OrderDetails(Long id, String customerName, List<Line> lines) {

    public record Line(String sku, String productName, int quantity, BigDecimal price) {
    }

    static OrderDetails from(PurchaseOrder order) {
        var lines = order.getLines().stream()
                .map(l -> new Line(l.getProduct().getSku(), l.getProduct().getName(), l.getQuantity(), l.getPrice()))
                .toList();
        return new OrderDetails(order.getId(), order.getCustomer().getName(), lines);
    }
}
```

```java title="OrderQueryService.java"
@Transactional(readOnly = true)
public OrderDetails details(Long id) {
    return orders.findWithDetailsById(id)
            .map(OrderDetails::from)
            .orElseThrow(() -> new OrderNotFoundException(id));
}
```

The controller returns `OrderDetails`. Everything it contains was loaded in one query inside the transaction.

### Real-life scenario

A dashboard endpoint returned `Customer` entities, and Jackson walked `customer.orders` and `order.lines`, issuing about 120 queries per request from the serializer. The team turned off open-in-view, and 23 endpoints failed in staging with `LazyInitializationException`. They fixed them one at a time with entity graphs and DTO records, then added an ArchUnit rule that fails the build if a controller method returns an `@Entity` type. The dashboard went from 120 queries to 3, and the remaining endpoints could no longer regress silently.

### Pitfalls

- Turning open-in-view back on, or switching associations to `EAGER`, to make the exception go away.
- Fixing serialisation with `@JsonIgnore` and `@JsonManagedReference` on entities. The API stays coupled to the schema; use DTOs.
- Lombok `@ToString` on entities. Logging an entity touches lazy collections and throws or runs queries.
- Accepting entities as `@RequestBody`. Clients can set fields they shouldn't, such as `id` or `role`.
- Sprinkling `Hibernate.initialize()` through services. It works, but it's N+1 with extra steps.
