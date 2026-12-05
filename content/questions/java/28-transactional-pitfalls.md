---
id: java-transactional-pitfalls
title: Your `@Transactional` method threw an exception, yet the rows it wrote are still in the database. What went wrong?
followUps:
  - q: When would you use `Propagation.REQUIRES_NEW`?
    a: >-
      When some work must commit or roll back independently of the caller, such as an audit or failure record that has
      to survive even if the business transaction rolls back. It suspends the outer transaction and uses a second
      connection, so use it sparingly, and it must be called through another bean's proxy, not through `this`.
  - q: What does `UnexpectedRollbackException` mean?
    a: >-
      An inner `@Transactional` method with the default `REQUIRED` propagation threw a runtime exception, which marked
      the shared transaction rollback-only. The outer method caught that exception and tried to commit, so Spring rolled
      back anyway and threw `UnexpectedRollbackException` to say the commit you expected did not happen. Either let the
      exception propagate or run the inner work in `REQUIRES_NEW`.
  - q: Where should `@Transactional` go, and what does `readOnly = true` do?
    a: >-
      On service methods that define one business unit of work, not on controllers, and usually not on individual
      repository calls, because the boundary must cover all the writes that succeed or fail together. `readOnly = true`
      tells Spring and Hibernate the method will not write, so Hibernate skips dirty checking and flushing, and a
      routing data source can send the query to a read replica.
difficulty: hard
tags: [spring, senior]
order: 28
answer: >-
  `@Transactional` works through a Spring proxy, so the usual causes are cases where the proxy never sees the call or
  decides not to roll back. By default Spring rolls back only on unchecked exceptions and `Error`, so a checked
  exception like `IOException` still commits unless you set `rollbackFor`. Self-invocation bypasses the proxy: calling
  `importFile()` from another method of the same class runs with no transaction, so each repository `save` commits on
  its own. Catching the exception inside the method also lets it commit, and the same proxy rule means `private`
  methods, objects created with `new`, and work handed to another thread are not covered. I fix it by calling through
  another bean, setting `rollbackFor`, or using `TransactionTemplate` for fine-grained control.
---

### How it works

Spring wraps the bean in a proxy. A call that comes **through the proxy** reaches the transaction interceptor, which gets a connection, begins a transaction, calls your method, and then commits or rolls back according to the rollback rules. A call from inside the bean (`this.method()`) never touches the proxy.

### Example

```java title="CustomerImportService.java (two bugs)"
@Service
public class CustomerImportService {
    private final CustomerRepository customers;

    public CustomerImportService(CustomerRepository customers) {
        this.customers = customers;
    }

    public void importAll(List<Path> files) throws IOException {
        for (Path file : files) {
            importFile(file);                            // this.importFile(): bypasses the proxy
        }
    }

    @Transactional
    public void importFile(Path file) throws IOException {
        try (BufferedReader reader = Files.newBufferedReader(file)) {
            String line;
            while ((line = reader.readLine()) != null) {
                customers.save(Customer.fromCsv(line));  // each save commits in its own transaction
            }
        }
    }
}
```

Even when `importFile` is called through the proxy, an `IOException` halfway through the file is checked, so the rows saved so far are committed.

```java title="CustomerFileImporter.java (fixed)"
@Service
public class CustomerFileImporter {
    private final CustomerRepository customers;

    public CustomerFileImporter(CustomerRepository customers) {
        this.customers = customers;
    }

    @Transactional(rollbackFor = IOException.class)
    public void importFile(Path file) throws IOException {
        try (BufferedReader reader = Files.newBufferedReader(file)) {
            String line;
            while ((line = reader.readLine()) != null) {
                customers.save(Customer.fromCsv(line));
            }
        }
    }
}
```

`CustomerImportService.importAll` now injects `CustomerFileImporter` and calls `importer.importFile(file)`, so every file goes through the proxy and is all-or-nothing.

### Common causes

| Cause | Why it fails | Fix |
| --- | --- | --- |
| Self-invocation | `this.method()` skips the proxy | Move the method to another bean, or use `TransactionTemplate` |
| Checked exception | Default rollback is only for `RuntimeException` and `Error` | `rollbackFor = Exception.class`, or throw unchecked exceptions |
| Exception caught inside | The method returns normally, so it commits | Rethrow, or mark the transaction rollback-only |
| `private` method | A proxy cannot override it | Make it non-private and call it through the bean |
| Object created with `new` | Not a Spring bean, so no proxy | Inject it |
| `@Async` or a new thread | Transactions are bound to the current thread | Start a transaction inside the async method |
| Remote calls inside the transaction | Holds a DB connection and row locks for the whole call | Keep transactions short; call slow APIs outside |

### Real-life scenario

A nightly customer import failed on a corrupt line in the middle of a file, yet the first 4,000 rows were in the database, and rerunning the job created duplicates. Both bugs above were present. Moving `importFile` to its own bean with `rollbackFor = IOException.class` made each file atomic, so a failed file could simply be fixed and rerun.

### Pitfalls

- `@Transactional` on a controller, stretching transactions across serialisation and slow clients.
- Expecting `REQUIRES_NEW` to work through self-invocation. It is ignored just like `REQUIRED`.
- Very long transactions in batch jobs. Commit in chunks so a failure does not roll back an hour of work and locks are not held for the whole run.
