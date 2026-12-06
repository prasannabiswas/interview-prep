---
id: spring-boot-schema-migrations
title: You must rename a column on a 200-million-row table with zero downtime, while old and new pods run side by side during a rolling deploy. How do you do it with Flyway, and what should `ddl-auto` be in production?
alsoAsked: How do you manage database schema changes in Spring Boot, and why not use ddl-auto=update?
followUps:
  - q: Should migrations run at application startup or as a separate deployment step?
    a: >-
      At startup is simple and keeps schema and code in step, and Flyway takes a database lock so only one pod migrates
      while the others wait. But a long migration blocks every starting pod, can trip startup and liveness probes, and
      forces the app's database user to have DDL rights. For large or risky changes, run Flyway as a Kubernetes Job or
      pipeline step before the rollout, with a separate DDL user, and set `spring.flyway.enabled=false` in the app while
      keeping `ddl-auto=validate`.
  - q: Flyway or Liquibase?
    a: >-
      Flyway runs plain SQL files in version order and is easy to review. Liquibase describes changesets in XML, YAML or
      SQL and adds database-neutral change types, preconditions, contexts and rollback blocks. Both record what ran in a
      history table (`flyway_schema_history`, `DATABASECHANGELOG`). Single-database teams comfortable with SQL usually
      pick Flyway; products that ship to several database vendors lean towards Liquibase. Either way, production fixes
      are usually rolled forward with a new migration, not rolled back.
  - q: What is wrong with `ddl-auto=update`?
    a: >-
      It only adds things: a renamed field looks like a brand-new column, and nothing is ever dropped or migrated. There
      is no review, no history and no data migration, it can lock big tables at startup, and two environments can end
      up with different schemas. It is fine for a prototype; anything shared needs versioned migrations.
difficulty: medium
tags: [spring, databases, release]
order: 9
answer: >-
  In production `ddl-auto` is `none`, or `validate` so Hibernate checks its mappings against the schema at startup and
  never changes it. Schema changes are versioned scripts, such as Flyway's `V42__add_email_address.sql` or Liquibase
  changesets, kept in the repo and applied by Boot at startup or by a separate job before the rollout. In Boot 4 that
  needs `spring-boot-starter-flyway` or `spring-boot-starter-liquibase`; the bare library no longer triggers
  auto-configuration. A rename can't be a single step during a rolling deploy, because old pods still read the old
  column. I use expand and contract: release 1 adds the new column and writes to both, a batched backfill copies
  existing rows, release 2 reads only the new column, and release 3 drops the old one once no old pod is left. Every
  migration must work with the version that is still running. On a big table I also avoid long locks: build indexes
  concurrently, set a lock timeout, and never edit a migration that has already run, because Flyway's checksum check
  will fail.
---

### Definition

| `spring.jpa.hibernate.ddl-auto` | What Hibernate does | Where it belongs |
| --- | --- | --- |
| `none` | Nothing | Production (the default unless the database is embedded) |
| `validate` | Fails startup if mappings and schema disagree | Production, tests that use migrations |
| `update` | Adds missing tables and columns, never drops | Prototypes only |
| `create`, `create-drop` | Drops and recreates the schema | Throwaway tests (the default for embedded databases without Flyway or Liquibase) |

Expand and contract for a rename from `email` to `email_address`:

| Release | Schema | Code |
| --- | --- | --- |
| 1 (expand) | Add nullable `email_address` | Write both columns, read `email` |
| Backfill | Copy `email` to `email_address` in batches | No change |
| 2 | Add `NOT NULL` if needed | Read and write `email_address` only |
| 3 (contract) | Drop `email` | No change |

At every step, the release before it can still run against the new schema.

### Example

```kotlin title="build.gradle.kts (excerpt)"
dependencies {
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    runtimeOnly("org.flywaydb:flyway-database-postgresql")
}
```

```yaml title="application.yml"
spring:
  jpa:
    hibernate:
      ddl-auto: validate
  flyway:
    locations: classpath:db/migration
```

```sql title="db/migration/V42__add_email_address.sql"
SET LOCAL lock_timeout = '5s';
ALTER TABLE customer ADD COLUMN email_address varchar(320);
```

```sql title="db/migration/V43__index_email_address.sql"
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_customer_email_address ON customer (email_address);
```

```properties title="db/migration/V43__index_email_address.sql.conf"
executeInTransaction=false
```

PostgreSQL refuses `CREATE INDEX CONCURRENTLY` inside a transaction, so that script gets its own Flyway script configuration file.

```java title="EmailBackfillJob.java"
@Component
class EmailBackfillJob {

    private final JdbcClient jdbc;

    EmailBackfillJob(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Scheduled(fixedDelay = 1000)
    void copyBatch() {
        jdbc.sql("""
                UPDATE customer SET email_address = email
                WHERE id IN (SELECT id FROM customer WHERE email_address IS NULL AND email IS NOT NULL LIMIT 5000)
                """).update();
    }
}
```

Small batches keep each transaction and its row locks short; the job is deleted in release 2.

### Real-life scenario

A team added a `NOT NULL` column with a computed default to a 300-million-row table in one Flyway script that ran at startup. The `ALTER` rewrote the table under an exclusive lock for 25 minutes. Every new pod waited for Flyway's lock, the liveness probe killed them after 60 seconds, and the old pods could not write to the locked table, so the service was down for the whole migration. The fix was a process change: big migrations run as a separate job before the deploy, go through expand and contract, and set a `lock_timeout` so a blocked `ALTER` fails fast instead of queueing every query behind it.

### Pitfalls

- Editing a migration that already ran. Flyway's checksum validation fails on every environment that applied the old version.
- Renaming or dropping a column in the same release that stops using it. Old pods in the rolling deploy break immediately.
- Running `ddl-auto=update` "just to add one column" in production.
- Upgrading to Boot 4 and keeping only `flyway-core`. Without `spring-boot-starter-flyway`, migrations stop running, and with `validate` startup then fails on the first missing column.
- Testing migrations only on an empty database. Run them against a production-sized copy to see lock times.
