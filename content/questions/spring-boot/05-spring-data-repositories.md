---
id: spring-boot-spring-data-repositories
title: A product search endpoint has eight optional filters and pages through five million rows. Would you build it with derived queries, `@Query`, projections or Specifications, and should it return a `Page` or a `Slice`?
alsoAsked: Explain derived queries, @Query, projections, paging and Specifications in Spring Data JPA.
followUps:
  - q: Interface projection or DTO record, which do you prefer?
    a: >-
      Both let Hibernate select only the columns you declare, and neither creates managed entities. Interface
      projections are proxies; an "open" one that uses `@Value` SpEL fetches the whole entity and loses the benefit. A
      record works in a JPQL constructor expression (`select new com.acme.ProductRow(p.id, p.name)`), is a plain object
      in tests, and serialises predictably. I default to records and use closed interface projections when I want
      nested projections on a derived query.
  - q: Why is returning `Page<Product>` straight from a controller a bad idea?
    a: >-
      It serialises entities, which can trigger lazy loading and exposes every column. The JSON shape of `PageImpl` is
      also not a stable contract, and Spring Data logs a warning when it is serialised. Map the content to DTOs and
      either return your own page record or enable `@EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO)` so
      Spring Data writes a stable `PagedModel`.
  - q: When is a derived query the wrong tool?
    a: >-
      When the method name needs more than two or three conditions, `OR` groups, optional parameters, fetch joins or
      aggregates. A name like `findByNameContainingIgnoreCaseAndCategoryAndPriceBetweenAndActiveTrue` is a smell. Also
      watch derived deletes: `deleteByStatus` loads every matching entity and removes them one by one so that
      lifecycle callbacks fire. For bulk work, use a `@Modifying` JPQL `delete` or `update`.
difficulty: easy
tags: [spring, databases]
order: 5
answer: >-
  Spring Data generates the repository implementation from an interface. Derived queries such as
  `findByStatusAndCreatedAtAfter` are parsed from the method name and suit one or two fixed conditions. `@Query` takes
  JPQL, or native SQL with `nativeQuery = true`, for joins, fetch joins and aggregates. For read-only screens I return
  DTO records or interface projections, so Hibernate selects only the needed columns and doesn't track entities. Eight
  optional filters are a job for Specifications: each filter is a small reusable predicate, and I combine only the ones
  whose parameter is present. For paging, `Page` runs an extra `count(*)` to report the total, which on a big table can
  cost more than the page itself. `Slice` fetches one extra row to know whether a next page exists and skips the count,
  which suits infinite scroll. Offset paging also gets slower the deeper you go, so for deep scrolling I use keyset
  scrolling with `Window` and `ScrollPosition`.
---

### Definition

| Tool | Good for | Limits |
| --- | --- | --- |
| Derived query (`findByCategoryAndActiveTrue`) | One to three fixed conditions | Long names, no optional filters |
| `@Query` (JPQL or native) | Joins, `JOIN FETCH`, aggregates, bulk `@Modifying` updates | Checked at startup for JPQL; native SQL is not portable |
| Interface or DTO record projection | Read-only lists and reports | Not managed, so changes aren't saved |
| `Specification` (`JpaSpecificationExecutor`) | Dynamic filters built at run time | Criteria API is verbose; Querydsl is an alternative |
| `Page<T>` | UIs that show "page 3 of 120" | Extra count query |
| `Slice<T>` | "Load more" and infinite scroll | No total |
| `Window<T>` with `ScrollPosition` | Deep or stable scrolling (keyset) | Needs a unique, indexed sort key |

### Example

```java title="ProductRow.java"
public record ProductRow(Long id, String name, BigDecimal price, String brandName) {
}
```

```java title="ProductRepository.java"
public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    List<Product> findTop20ByCategoryAndActiveTrueOrderByCreatedAtDesc(String category);

    @Query("""
            select new com.acme.catalog.ProductRow(p.id, p.name, p.price, b.name)
            from Product p join p.brand b
            where p.active = true and p.category = :category
            """)
    Slice<ProductRow> findRows(@Param("category") String category, Pageable pageable);

    Window<Product> findFirst50ByActiveTrueOrderByIdAsc(ScrollPosition position);

    @Modifying(clearAutomatically = true)
    @Query("update Product p set p.active = false where p.updatedAt < :cutoff")
    int deactivateStale(@Param("cutoff") Instant cutoff);
}
```

```java title="ProductSpecs.java"
final class ProductSpecs {

    static Specification<Product> inCategory(String category) {
        return (root, query, cb) -> cb.equal(root.get("category"), category);
    }

    static Specification<Product> priceBetween(BigDecimal min, BigDecimal max) {
        return (root, query, cb) -> cb.between(root.get("price"), min, max);
    }

    static Specification<Product> nameContains(String text) {
        return (root, query, cb) -> cb.like(cb.lower(root.get("name")), "%" + text.toLowerCase() + "%");
    }
}
```

```java title="ProductSearchService.java"
@Transactional(readOnly = true)
public Page<ProductView> search(ProductFilter filter, Pageable pageable) {
    var specs = new ArrayList<Specification<Product>>();
    if (filter.category() != null) specs.add(ProductSpecs.inCategory(filter.category()));
    if (filter.minPrice() != null && filter.maxPrice() != null) {
        specs.add(ProductSpecs.priceBetween(filter.minPrice(), filter.maxPrice()));
    }
    if (filter.text() != null) specs.add(ProductSpecs.nameContains(filter.text()));
    return products.findAll(Specification.allOf(specs), pageable).map(ProductView::from);
}
```

`Specification.allOf` with an empty list matches everything, so no filters means "all products".

### Real-life scenario

An admin product list returned `Page<Product>` and took 2.5 seconds per page on a 5-million-row table. The SQL log showed the page query took 40 ms; the `select count(*)` with the same `LIKE` filter took 2.4 seconds. The UI only had "Next" and "Previous" buttons, so the endpoint switched to `Slice<ProductRow>` with a DTO projection, and the count disappeared. The export job that walked every row moved to keyset scrolling with `Window`, because offset paging at page 40,000 was scanning and discarding two million rows per request.

### Pitfalls

- Using `Page` by default. If nobody shows the total, the count query is wasted work.
- Building JPQL by string concatenation for optional filters. It's an injection risk and unreadable; use Specifications or Querydsl.
- Forgetting `clearAutomatically` on a `@Modifying` query. Entities already in the persistence context keep their old values.
- Writing a `LIKE '%text%'` filter and expecting an index to help. A leading wildcard needs full-text search or a trigram index.
- Sorting a keyset `Window` on a non-unique column. Rows with equal values get skipped or repeated; add the id as a tie-breaker.
