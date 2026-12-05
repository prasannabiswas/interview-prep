---
id: java-jpa-n-plus-one
title: Loading 50 orders fires 51 SQL queries. What is the N+1 problem in Spring Data JPA, and how do you fix it without making everything EAGER?
followUps:
  - q: What causes `LazyInitializationException`, and is `spring.jpa.open-in-view` the fix?
    a: >-
      It is thrown when you touch a lazy association after the persistence context has closed, typically in a
      controller or during JSON serialisation after the transactional service method returned. Open-in-view, on by
      default in Spring Boot with a startup warning, keeps the session open for the whole request, which hides the error
      but runs lazy queries from the web layer and holds a connection longer. Turn it off and fetch what the response
      needs in the service.
  - q: Why not just mark the associations `FetchType.EAGER`?
    a: >-
      EAGER applies to every query that loads the entity, so screens that do not need the association pay for it too,
      and a query cannot switch it back to lazy. With JPQL queries Hibernate still loads EAGER associations with extra
      selects after the main query, so you can keep the N+1 and add over-fetching. Keep associations lazy and decide per
      use case.
  - q: Can you combine `JOIN FETCH` on a collection with pagination?
    a: >-
      Not safely. The join returns one row per child, so the database cannot apply the limit to parent rows. Hibernate
      logs warning HHH90003004 and paginates in memory after loading everything. Page over parent ids first and then
      fetch those parents with their collections, or rely on batch fetching.
difficulty: hard
tags: [spring, performance, senior]
order: 27
answer: >-
  N+1 means one query loads N parent rows, and then touching a lazy association on each one triggers another query
  per row: 1 query for 50 orders plus 50 for their lines. JPA makes `@OneToMany` and `@ManyToMany` lazy by default but
  `@ManyToOne` and `@OneToOne` eager, and with JPQL even eager associations are loaded through extra selects. I spot it
  by logging SQL or enabling Hibernate statistics, then fix it per use case: `JOIN FETCH` in a `@Query` or an
  `@EntityGraph` to load the association in the same query, `hibernate.default_batch_fetch_size` to load lazy
  associations in batches with an `IN` clause, or a DTO projection that selects only the columns the screen needs. I
  keep associations lazy, mark `@ManyToOne` as `LAZY` explicitly and turn off open-in-view.
---

### Definition

| Association | Default fetch type |
| --- | --- |
| `@ManyToOne`, `@OneToOne` | `EAGER` |
| `@OneToMany`, `@ManyToMany` | `LAZY` |

A lazy association is a proxy or an uninitialised collection. The first time code touches it inside an open persistence context, Hibernate runs a query for that one parent. In a loop over N parents, that is N extra queries.

### Example

```java title="PurchaseOrder.java"
@Entity
@Table(name = "orders")
public class PurchaseOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    private Customer customer;

    @OneToMany(mappedBy = "order")
    private List<OrderLine> lines = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    private OrderStatus status;

    public List<OrderLine> getLines() {
        return lines;
    }
}
```

```java title="OrderReportService.java (N+1)"
@Transactional(readOnly = true)
public Map<Long, Integer> lineCounts() {
    return orderRepository.findByStatus(OrderStatus.PAID).stream()    // 1 query for the orders
            .collect(Collectors.toMap(
                    PurchaseOrder::getId,
                    o -> o.getLines().size()));                        // +1 query per order
}
```

```java title="OrderRepository.java (fixes)"
public interface OrderRepository extends JpaRepository<PurchaseOrder, Long> {

    List<PurchaseOrder> findByStatus(OrderStatus status);

    @Query("select o from PurchaseOrder o join fetch o.lines where o.status = :status")
    List<PurchaseOrder> findWithLinesByStatus(@Param("status") OrderStatus status);

    @EntityGraph(attributePaths = {"customer", "lines"})
    List<PurchaseOrder> findDetailedByStatus(OrderStatus status);

    @Query("""
            select new com.acme.orders.OrderSummary(o.id, c.name, size(o.lines))
            from PurchaseOrder o join o.customer c
            where o.status = :status
            """)
    List<OrderSummary> findSummaries(@Param("status") OrderStatus status);
}
```

```yaml title="application.yml"
spring:
  jpa:
    open-in-view: false
    properties:
      hibernate:
        default_batch_fetch_size: 50
        generate_statistics: true
logging:
  level:
    org.hibernate.SQL: debug
```

| Fix | How | Watch out for |
| --- | --- | --- |
| `JOIN FETCH` | JPQL in `@Query` | No pagination with collection fetches; fetching two `List` collections at once throws `MultipleBagFetchException` |
| `@EntityGraph` | Annotation on a repository method | The same join limits as `JOIN FETCH` |
| Batch fetching | `default_batch_fetch_size` or `@BatchSize` | Still 1 + N/50 queries, but it fixes every lazy association at once |
| DTO projection | `select new …` or an interface projection | Read-only data, no entity to modify |

### Real-life scenario

An admin order list took 4 seconds. The SQL log showed one `select` for the page of orders followed by 50 `select … from order_lines where order_id = ?` and up to 50 customer lookups. An `@EntityGraph` for the list endpoint and a batch size of 50 brought it to three queries and under 200 ms. A test now asserts the query count so the regression cannot come back silently.

### Pitfalls

- Fixing N+1 globally with `EAGER`. It moves the cost to every other query.
- Serialising entities directly in controllers. Jackson walks lazy associations and triggers queries, or `LazyInitializationException` once open-in-view is off.
- Testing with three rows. N+1 only hurts at production data sizes, so watch the query count, not the response time.
