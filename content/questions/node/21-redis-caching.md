---
id: node-redis-caching
title: A product endpoint takes 800 ms on a heavy query. Where would you add Redis caching, and how do you avoid stale data and stampedes?
followUps:
  - q: Why delete the cache key on update instead of writing the new value into it?
    a: >-
      Two concurrent updates can write the cache in the opposite order to the database, leaving an old value cached
      until the TTL expires. Deleting after the database commit means the next read loads the current row. Some teams
      also delete again after a short delay to cover a reader that loaded old data just before the write.
  - q: When is an in-process cache better than Redis?
    a: >-
      For small, read-heavy data that rarely changes and can be slightly stale per instance, such as feature flags or a
      list of countries, an in-memory LRU avoids a network round trip entirely. The costs are that every instance holds
      its own copy, invalidating across instances is hard, and it adds to heap usage. Many services use both: a
      short-lived local LRU in front of Redis.
  - q: What should you never cache under a shared key?
    a: >-
      Personalised or permission-filtered responses under a key that doesn't include the user or tenant, because one
      user's data would be served to another. Also avoid caching errors for long, storing very large values that slow
      Redis down, and caching anything where a stale value is unacceptable, such as a balance used to approve a
      payment.
difficulty: medium
tags: [caching, databases, performance]
order: 21
answer: >-
  I would use the cache-aside pattern in the service layer: build a key from the inputs, for example `product:v1:42`,
  try Redis first, and on a miss run the query, store the result with a TTL and return it. Staleness is controlled two
  ways: a TTL that matches how stale the data is allowed to be, and explicit invalidation that deletes the key right
  after the database write commits. For hot keys I protect against a stampede, where many requests miss at the same
  moment and all hit the database, by letting only one request rebuild the value while the others wait for it, and by
  adding random jitter to TTLs so keys don't all expire together. Redis is a cache, not the source of truth, so the
  endpoint must still work, only slower, if Redis is down.
---

### Caching patterns

| Pattern | How it works | Typical use |
| --- | --- | --- |
| Cache-aside (lazy loading) | App reads the cache; on a miss, reads the DB and fills the cache | Most API read paths |
| Read-through | A cache layer or library loads from the DB on a miss | Same idea, hidden behind a helper |
| Write-through | Writes go to the cache and the DB together | Data read right after it is written |
| Write-behind | Writes go to the cache and are flushed to the DB later | Counters and analytics; risk of data loss |

### Cache-aside with invalidation

```ts title="product-cache.ts"
import { createClient } from 'redis';

const redis = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true });
redis.on('error', (err) => logger.warn({ err }, 'redis error'));
await redis.connect();

const TTL_SECONDS = 300;
const productKey = (id: string) => `product:v1:${id}`;

export async function getProduct(id: string): Promise<Product | null> {
  try {
    const cached = await redis.get(productKey(id));
    if (cached) return JSON.parse(cached) as Product;
  } catch (err) {
    logger.warn({ err }, 'cache read failed, using the database');
  }

  const product = await db.products.findById(id);
  if (product) {
    const ttl = TTL_SECONDS + Math.floor(Math.random() * 60);
    redis.set(productKey(id), JSON.stringify(product), { EX: ttl }).catch(() => {});
  }
  return product;
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  const product = await db.products.update(id, input);
  await redis.del(productKey(id));
  return product;
}
```

`disableOfflineQueue` makes commands fail fast while Redis is unreachable, instead of queuing until it comes back, so the database fallback actually runs. The `v1` in the key lets you change the cached shape by bumping the version instead of flushing Redis.

### Stopping a stampede

When a popular key expires, hundreds of requests can miss at once. Within one instance, share the in-flight promise so only one query runs:

```ts title="single-flight.ts"
const inFlight = new Map<string, Promise<Product | null>>();

export function getProductOnce(id: string): Promise<Product | null> {
  let pending = inFlight.get(id);
  if (!pending) {
    pending = getProduct(id).finally(() => inFlight.delete(id));
    inFlight.set(id, pending);
  }
  return pending;
}
```

Across many instances, use a short Redis lock (`SET lock:product:42 <token> NX PX 5000`) so one instance rebuilds while others briefly serve the old value or wait, or refresh hot keys in the background before they expire.

### Key and TTL design

| Decision | Guideline |
| --- | --- |
| Key format | `entity:version:id[:variant]`, such as `product:v1:42` or `search:v2:<hash of query>` |
| Per-user data | Include the user or tenant ID in the key |
| TTL | As long as the business tolerates staleness: seconds for stock, hours for a catalogue |
| Memory limit | Set `maxmemory` with an eviction policy such as `allkeys-lru` so Redis evicts instead of erroring |

### Pitfalls

- **Caching without invalidation**, so users see their own edits disappear until the TTL expires.
- **Making Redis a hard dependency** of a read path that could fall back to the database.
- **Huge values or `KEYS *` in production**, which block Redis's single thread; use `SCAN` instead.
- **Caching before measuring.** Sometimes an index fixes the 800 ms query and no cache is needed at all.
