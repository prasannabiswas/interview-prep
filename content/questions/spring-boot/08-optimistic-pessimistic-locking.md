---
id: spring-boot-optimistic-pessimistic-locking
title: Two support agents edit the same order at the same time, and one agent's change silently disappears. How do you prevent lost updates with JPA, and when would you pick pessimistic locking instead?
alsoAsked: Optimistic vs pessimistic locking in Spring Data JPA, and how do you handle OptimisticLockingFailureException?
followUps:
  - q: Where does the retry go relative to `@Transactional`, and why?
    a: >-
      Outside it. When the commit fails, the transaction rolls back and the persistence context holds stale entities, so
      retrying inside the same transaction repeats the same stale write. Put the retry on a separate bean that calls
      the transactional method, so each attempt starts a new transaction, reloads the row and reapplies the change. In
      Boot 4 that is Spring Framework 7's `@Retryable` with `@EnableResilientMethods`; Spring Retry is no longer in
      Boot's dependency management.
  - q: How do you carry the version through a REST API?
    a: >-
      Return the version as an `ETag` and require clients to send it back in `If-Match`. The service compares it with
      the current version and rejects a mismatch with 409 or 412. Compare it explicitly: Hibernate checks the version it
      loaded into the persistence context, not a value you copy onto a managed entity from a DTO.
  - q: What does pessimistic locking cost you?
    a: >-
      Row locks are held until commit, so other writers wait and hold pooled connections while they do. Two transactions
      that lock rows in different orders can deadlock, and a slow call inside the transaction stretches every wait. Set
      a lock timeout with the `jakarta.persistence.lock.timeout` hint, lock rows in a consistent order (for example by
      id), and keep those transactions to a few statements.
difficulty: hard
tags: [spring, databases, concurrency, senior]
order: 8
answer: >-
  That is a lost update: both transactions read version N, both write, and the last commit wins. With optimistic
  locking I add a `@Version` column. Hibernate then adds `where id = ? and version = ?` to every update and increments
  the version, so the second writer updates zero rows and Spring throws `ObjectOptimisticLockingFailureException`. For a
  human edit, the version must round-trip through the client, for example as an `ETag` and `If-Match`, and the server
  answers 409 instead of retrying, because only the user can merge the two edits. For a short automated
  read-modify-write, I retry the whole transaction a few times with jitter, from outside the transactional method.
  Pessimistic locking (`@Lock(PESSIMISTIC_WRITE)`, which issues `select … for update`) blocks other writers until
  commit. I use it when conflicts are frequent and retries would thrash, and I keep those transactions short with a lock
  timeout. For counters such as stock, a conditional `update … where qty >= ?` needs no lock at all.
---

### Definition

| | Optimistic (`@Version`) | Pessimistic (`PESSIMISTIC_WRITE`) | Atomic conditional update |
| --- | --- | --- | --- |
| How | `update … where id = ? and version = ?` | `select … for update` row lock | `update … set qty = qty - ? where id = ? and qty >= ?` |
| A conflict shows up as | `OptimisticLockingFailureException` at flush or commit | Waiting, then a lock timeout | Zero rows updated |
| Best for | Low contention, long think time (UI edits) | Few hot rows, short transactions | Counters, stock, balances |
| Cost | Retries, or users redoing edits | Blocking, deadlocks, held connections | Only simple invariants |

`ObjectOptimisticLockingFailureException` is Spring's translation of JPA's `OptimisticLockException`, and it extends `OptimisticLockingFailureException`, so catch the parent type.

### Example

```java title="CustomerOrder.java"
@Entity
public class CustomerOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE)
    private Long id;

    @Version
    private long version;

    private String shippingAddress;

    public long getVersion() {
        return version;
    }

    public void changeShippingAddress(String address) {
        this.shippingAddress = address;
    }
}
```

A human edit: compare the version, never retry.

```java title="OrderEditService.java"
@Transactional
public OrderView changeAddress(long id, long expectedVersion, String address) {
    var order = orders.findById(id).orElseThrow(() -> new OrderNotFoundException(id));
    if (order.getVersion() != expectedVersion) {
        throw new StaleOrderException(id);
    }
    order.changeShippingAddress(address);
    orders.flush();
    return OrderView.from(order);
}
```

The `flush()` makes Hibernate run the update now, so the returned view carries the new version for the next `ETag`.

```java title="ConflictHandler.java"
@RestControllerAdvice
class ConflictHandler {

    @ExceptionHandler({StaleOrderException.class, OptimisticLockingFailureException.class})
    ProblemDetail conflict() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "This order was changed by someone else. Reload it and try again.");
    }
}
```

An automated read-modify-write: retry outside the transaction.

```java title="StockReservations.java"
@Configuration
@EnableResilientMethods
class ResilienceConfig {
}

@Service
class StockReservations {

    private final StockWriter writer;

    StockReservations(StockWriter writer) {
        this.writer = writer;
    }

    @Retryable(includes = OptimisticLockingFailureException.class, maxRetries = 3, delay = 20, jitter = 10)
    public void reserve(long productId, int quantity) {
        writer.reserve(productId, quantity);
    }
}

@Service
class StockWriter {

    private final StockRepository stock;

    StockWriter(StockRepository stock) {
        this.stock = stock;
    }

    @Transactional
    public void reserve(long productId, int quantity) {
        stock.findById(productId).orElseThrow().take(quantity);
    }
}
```

Pessimistic and lock-free alternatives:

```java title="WalletRepository.java"
public interface WalletRepository extends JpaRepository<Wallet, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "2000"))
    @Query("select w from Wallet w where w.id = :id")
    Optional<Wallet> findForUpdate(@Param("id") long id);

    @Modifying
    @Query("update Wallet w set w.balance = w.balance - :amount where w.id = :id and w.balance >= :amount")
    int debitIfEnough(@Param("id") long id, @Param("amount") BigDecimal amount);
}
```

### Real-life scenario

An inventory service used `@Version` plus retries to decrement stock. During a flash sale, two thousand requests hit the same SKU in a few seconds; almost every transaction lost the race and retried, database CPU hit 100%, and checkouts timed out. The team replaced the read-modify-write with a single conditional `update` that returns the affected row count (0 means sold out), which needs no lock and no retry. They kept `@Version` on the order entity, where conflicts are rare and come from people editing.

### Pitfalls

- Copying the version from a request DTO onto a managed entity and expecting Hibernate to check it. It checks the version it loaded.
- Retrying inside the transaction, or retrying a user's edit automatically. The first repeats the stale write; the second overwrites the other user.
- Mixing JPQL bulk updates with `@Version`. Bulk updates don't increment the version, so increment it yourself in the query.
- Holding a pessimistic lock across a remote call. Every other writer waits for that call, and the pool drains.
- Using pessimistic locks with no timeout. Waiting threads pile up until the connection pool is exhausted.
