---
id: java-concurrent-maps
title: "`HashMap`, `Hashtable`, `Collections.synchronizedMap` or `ConcurrentHashMap`: which one backs a cache shared by request threads, and why?"
followUps:
  - q: Why doesn't `ConcurrentHashMap` allow null keys or values?
    a: >-
      In a concurrent map, `get(key)` returning `null` has to mean "absent". If nulls were allowed you would need a
      separate `containsKey` call to tell the two cases apart, and another thread could change the map between the two
      calls. Banning nulls removes that ambiguity.
  - q: Is `if (!map.containsKey(k)) map.put(k, v)` safe on a `ConcurrentHashMap`?
    a: >-
      No. Each call is thread-safe on its own, but the pair is a check-then-act race: two threads can both see the key
      missing and both put. Use the atomic methods `putIfAbsent`, `computeIfAbsent`, `compute` or `merge` instead.
  - q: How did `ConcurrentHashMap` change between Java 7 and Java 8?
    a: >-
      Java 7 split the map into segments (16 by default), each a lock-protected mini hash table, so at most that many
      writers could proceed at once. Java 8 removed segments: an empty bucket is filled with a CAS, a non-empty one is
      locked by synchronizing on its first node, reads take no lock, and long chains become trees as in `HashMap`.
difficulty: medium
tags: [collections, concurrency]
order: 9
answer: >-
  `HashMap` is not thread-safe, so concurrent writes can lose updates or corrupt it. `Hashtable` and
  `Collections.synchronizedMap` are thread-safe by locking the whole map on every call, so every request thread queues
  on one lock, and you still have to lock manually while iterating. `ConcurrentHashMap` locks only the bucket being
  written, reads never block, its iterators never throw `ConcurrentModificationException`, and it has atomic
  operations like `computeIfAbsent` and `merge`. For a shared cache I use `ConcurrentHashMap`, or a library like
  Caffeine when I also need a size limit and expiry.
---

### Definition

| | `HashMap` | `Hashtable` | `synchronizedMap` | `ConcurrentHashMap` |
| --- | --- | --- | --- | --- |
| Thread-safe | No | Yes | Yes | Yes |
| Locking | None | Every method `synchronized` on the map | One mutex around the wrapped map | CAS plus a lock per bucket; lock-free reads |
| Null keys / values | One null key, null values | Neither | Whatever the wrapped map allows | Neither |
| Iteration | Fail-fast | Fail-fast | Fail-fast; you must hold `synchronized (map)` | Weakly consistent, never throws |
| Under contention | Corrupts | All threads wait on one lock | All threads wait on one lock | Scales with the number of buckets |
| Status | Default for single-threaded use | Legacy, from Java 1.0 | Quick wrapper for an existing map | Default for concurrent use |

### Real-life scenario

A validation service compiled user-supplied regex patterns on every request. Caching them in a `HashMap` caused occasional lost entries and, under load, corrupted state. Wrapping it in `synchronizedMap` fixed correctness but every request queued on one lock. `ConcurrentHashMap.computeIfAbsent` gave a correct cache with no global lock.

### Example

```java title="PatternCache.java"
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

class PatternCache {
    private final ConcurrentHashMap<String, Pattern> patterns = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> hits = new ConcurrentHashMap<>();

    Pattern get(String regex) {
        hits.merge(regex, 1L, Long::sum);
        return patterns.computeIfAbsent(regex, Pattern::compile);
    }
}
```

`computeIfAbsent` runs the function at most once per key, even when many threads ask for the same key at the same moment, and `merge` increments the counter atomically.

### Pitfalls

- Doing slow work inside `computeIfAbsent`. The function runs while that bucket is locked, so other writers to it wait. For slow loads (a remote call), use a cache library with a loader, or store a `CompletableFuture` as the value.
- Modifying the same map from inside `compute` or `computeIfAbsent`. It can throw `IllegalStateException: Recursive update`.
- Trusting `size()` under heavy writes. It is an estimate while other threads are updating; `mappingCount()` returns a `long`.
- Iterating a `synchronizedMap` without `synchronized (map) { ... }` around the loop.
