---
id: spring-transaction-propagation-isolation
title: A checkout calls `reserveStock()`, saves the order and writes an audit entry, each `@Transactional` on a different bean. How do you choose propagation for each, and what isolation level do they run at?
alsoAsked: Explain transaction propagation types and isolation levels in Spring.
followUps:
  - q: You set `isolation = SERIALIZABLE` on a service method, but it behaves like READ COMMITTED. Why?
    a: >-
      The method was called from inside an existing transaction, so with `REQUIRED` it joined that transaction and
      silently inherited its isolation level, timeout and read-only flag. Isolation is applied only when a new physical
      transaction starts. Put the setting on the outermost `@Transactional` method, or set
      `validateExistingTransaction = true` on the transaction manager so a mismatch fails instead of being ignored.
  - q: Why doesn't `NESTED` work the way you'd expect with JPA?
    a: >-
      `NESTED` is a savepoint inside the same JDBC transaction. `JpaTransactionManager` turns it off by default
      (`nestedTransactionAllowed = false`) because rolling back to a savepoint undoes the SQL but not the
      `EntityManager`'s state: the managed entities still hold the changes and can be flushed again later. It works
      well with `DataSourceTransactionManager` and plain JDBC or `JdbcClient` code.
  - q: PostgreSQL at `SERIALIZABLE` sometimes fails with "could not serialize access". How do you handle it?
    a: >-
      That is the database detecting a conflict and asking you to retry, and Spring translates it into a
      `ConcurrencyFailureException` subclass. Retry the whole transaction, not a statement inside it. In Spring 7,
      `@Retryable(includes = ConcurrencyFailureException.class)` next to `@Transactional` does that, because the retry
      advice sits outside the transaction advice by default, so every attempt runs in a fresh transaction.
difficulty: hard
tags: [spring, databases, concurrency, senior]
order: 10
answer: >-
  Propagation decides what a transactional method does when a transaction may already be running. The default,
  `REQUIRED`, joins the caller's transaction or starts one, so stock reservation and the order insert commit or roll
  back together. I'd mark `reserveStock()` as `MANDATORY` because reserving stock outside a checkout is a bug, and
  `MANDATORY` throws if no transaction exists. The audit write uses `REQUIRES_NEW`, which suspends the outer
  transaction and commits independently on a second connection, so a failed checkout still leaves its audit row.
  `NESTED` would instead give a savepoint inside the same transaction. Isolation decides which concurrency anomalies
  the database prevents; `Isolation.DEFAULT` means the database's own default, which is READ COMMITTED on PostgreSQL,
  Oracle and SQL Server and REPEATABLE READ on MySQL InnoDB. READ COMMITTED still allows non-repeatable reads, phantoms
  and lost updates, so for read-modify-write code I add optimistic locking with `@Version` or an atomic `UPDATE` rather
  than raising isolation everywhere.
---

### Definition

| Propagation | No transaction running | Transaction running |
| --- | --- | --- |
| `REQUIRED` (default) | Starts one | Joins it |
| `REQUIRES_NEW` | Starts one | Suspends it and starts an independent one on another connection |
| `NESTED` | Starts one | Sets a savepoint; inner rollback goes back to the savepoint (JDBC only) |
| `MANDATORY` | Throws `IllegalTransactionStateException` | Joins it |
| `SUPPORTS` | Runs without one | Joins it |
| `NOT_SUPPORTED` | Runs without one | Suspends it and runs without one |
| `NEVER` | Runs without one | Throws `IllegalTransactionStateException` |

| Anomaly | What happens |
| --- | --- |
| Dirty read | You read another transaction's uncommitted change, which may then roll back |
| Non-repeatable read | Reading the same row twice in one transaction returns different values |
| Phantom read | Re-running a range query returns rows that were not there before |
| Lost update | Two read-modify-write cycles overlap and one silently overwrites the other |

| Isolation | Dirty read | Non-repeatable read | Phantom read |
| --- | --- | --- | --- |
| `READ_UNCOMMITTED` | Possible | Possible | Possible |
| `READ_COMMITTED` | Prevented | Possible | Possible |
| `REPEATABLE_READ` | Prevented | Prevented | Possible by the SQL standard; PostgreSQL and InnoDB snapshots hide most |
| `SERIALIZABLE` | Prevented | Prevented | Prevented, at the cost of locks or serialization failures |

### Example

```java title="CheckoutService.java"
@Service
public class CheckoutService {
    private final StockService stock;
    private final OrderRepository orders;
    private final AuditLog audit;

    public CheckoutService(StockService stock, OrderRepository orders, AuditLog audit) {
        this.stock = stock;
        this.orders = orders;
        this.audit = audit;
    }

    @Transactional
    public Order checkout(Cart cart) {
        try {
            stock.reserve(cart.lines());
            Order order = orders.save(Order.from(cart));
            audit.record("CHECKOUT_OK", cart.id());
            return order;
        } catch (OutOfStockException e) {
            audit.record("CHECKOUT_FAILED", cart.id());
            throw e;
        }
    }
}
```

```java title="StockService.java"
@Service
public class StockService {

    @Transactional(propagation = Propagation.MANDATORY)
    public void reserve(List<CartLine> lines) {
        // decrement stock rows; must be part of the caller's checkout
    }
}
```

```java title="AuditLog.java"
@Service
public class AuditLog {
    private final AuditRepository entries;

    public AuditLog(AuditRepository entries) {
        this.entries = entries;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String type, String reference) {
        entries.save(new AuditEntry(type, reference, Instant.now()));
    }
}
```

The `CHECKOUT_FAILED` row commits in its own transaction even though `OutOfStockException` then rolls back the checkout.

A lost update at READ COMMITTED, and two fixes:

```java title="LoyaltyService.java"
@Transactional
public void addPoints(long customerId, int points) {
    Customer customer = customers.findById(customerId).orElseThrow();
    customer.setPoints(customer.getPoints() + points);
}
```

Two concurrent calls both read 100 points, and both write their own total, so one award disappears. Either add a `@Version` field to `Customer`, so the second commit fails with `ObjectOptimisticLockingFailureException` and can be retried, or do the arithmetic in the database with `update Customer c set c.points = c.points + :points where c.id = :id`.

### Real-life scenario

During a sale, checkouts started hanging for 30 seconds and then failing with Hikari connection timeouts. Every one of the 10 pooled connections was held by an outer checkout transaction, and each of those threads was waiting for a second connection for its `REQUIRES_NEW` audit write, which no thread could ever release. The Spring docs warn about this: with `REQUIRES_NEW`, the pool must be larger than the number of concurrent threads. The team moved the audit write out of the checkout transaction: a non-transactional facade now calls `checkout()` and then `audit.record()`, each in its own `REQUIRED` transaction, so no thread ever holds two connections at once.

### Pitfalls

- Declaring isolation, `timeout` or `readOnly` on a method that joins an existing transaction. They are silently ignored.
- `REQUIRES_NEW` on a hot path. Each request needs two connections at once, which can deadlock the pool under load.
- Expecting `NESTED` to work with `JpaTransactionManager` out of the box. It is disabled by default, and even when enabled it does not roll back entity state.
- Assuming READ COMMITTED prevents lost updates. It doesn't; use `@Version`, an atomic `UPDATE`, or `SELECT ... FOR UPDATE`.
