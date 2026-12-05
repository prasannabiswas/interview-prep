---
id: java-hashmap-internals
title: Walk me through what `HashMap.put` does internally, from `hashCode()` to treeification and resizing.
followUps:
  - q: Why is the capacity of a `HashMap` always a power of two?
    a: >-
      So the bucket index can be computed with a fast bit mask, `(n - 1) & hash`, instead of a modulo. It also makes
      resizing cheap: when the table doubles, each entry either stays at index `i` or moves to `i + oldCapacity`,
      decided by a single bit of its hash, so nothing has to be rehashed from scratch.
  - q: Why does a bucket switch to a tree only after 8 entries, and not straight away?
    a: >-
      Tree nodes are about twice the size of list nodes and slower to insert into, and with a decent hash function a
      bucket almost never reaches 8 entries (well under one in a million). Trees are a safety net against bad `hashCode`
      implementations or deliberate collision attacks, not the normal path. A tree turns back into a list at 6 entries,
      and while the table is smaller than 64 buckets the map resizes instead of treeifying.
  - q: What goes wrong if several threads `put` into the same `HashMap`?
    a: >-
      Updates can be lost, `size` can drift, and a concurrent resize can drop entries. Before Java 8, head insertion
      during resize could even create a cycle that sent `get()` into an infinite loop. Use `ConcurrentHashMap` for
      shared mutable maps.
difficulty: hard
tags: [collections, performance]
order: 7
answer: >-
  `HashMap` is an array of buckets. `put` calls `hashCode()`, mixes the high bits into the low bits with
  `h ^ (h >>> 16)`, and picks the bucket with `(n - 1) & hash`. If the bucket is empty the entry goes straight in;
  otherwise it walks the chain and replaces the value if it finds a key with the same hash that is `==` or `equals`,
  else appends a new node. If a chain grows past 8 nodes and the table has at least 64 buckets, that bucket becomes a
  red-black tree with O(log n) lookups. After the insert, if the size exceeds capacity × load factor (16 × 0.75 = 12 by
  default), the table doubles and the entries are redistributed.
---

### Definition

| Constant | Value | Meaning |
| --- | --- | --- |
| Default capacity | 16 | Number of buckets, allocated lazily on the first `put` |
| Load factor | 0.75 | Resize when `size > capacity × 0.75` |
| `TREEIFY_THRESHOLD` | 8 | A chain longer than this becomes a red-black tree |
| `UNTREEIFY_THRESHOLD` | 6 | A tree this small becomes a list again when the table is split on resize |
| `MIN_TREEIFY_CAPACITY` | 64 | Below this table size, resize instead of treeifying |

### How `put` works

1. **Hash**: `h = key.hashCode()`, then `h ^ (h >>> 16)` so the high bits influence small tables. A `null` key hashes to 0, so it always lives in bucket 0.
2. **Index**: `(n - 1) & hash`, where `n` is the table length.
3. **Empty bucket**: store a new node there.
4. **Occupied bucket**: compare the first node, then walk the list (or search the tree). A node with the same hash whose key is `==` or `equals` gets its value replaced, and the old value is returned.
5. **No match**: append a node at the tail. If the chain is now longer than 8, treeify it, or resize if the table has fewer than 64 buckets.
6. **Bookkeeping**: increment `modCount` (used by fail-fast iterators), and if `++size > threshold`, resize.

`get` repeats steps 1–2 and walks the bucket comparing hash first, then `equals`. Average cost is O(1); a treeified bucket bounds the worst case at O(log n).

### Resizing

The table doubles (16 → 32 → 64 …) and the threshold doubles with it. Because the capacity is a power of two, each node in bucket `i` either stays at `i` or moves to `i + oldCapacity`, depending on whether `hash & oldCapacity` is zero, and the order within each half is preserved.

### Example

```java title="BucketIndex.java"
static int bucketIndex(Object key, int capacity) {
    int h = (key == null) ? 0 : key.hashCode();
    int spread = h ^ (h >>> 16);
    return spread & (capacity - 1);
}
```

```java title="Presizing.java"
Map<String, Product> bySku = HashMap.newHashMap(200_000);
```

`HashMap.newHashMap(n)` (Java 19+) sizes the table so `n` entries fit without a resize. The older `new HashMap<>(n)` treats `n` as the *capacity*, so close to `n` entries can still trigger a resize.

### Real-life scenario

A pricing service loaded 200,000 SKUs into a default `HashMap` at startup, resizing over a dozen times and copying entries on each one. Presizing removed the resizes. In another incident a key class used `name.length()` as its hash code, so most keys collided into a handful of buckets and lookups crawled until the hash code was fixed.

### Pitfalls

- Mutating a key after inserting it: its hash changes but the node stays in the old bucket, so lookups miss it.
- Expecting iteration order. `HashMap` has none; use `LinkedHashMap` for insertion order or `TreeMap` for sorted keys.
- Sharing a `HashMap` between threads without synchronisation.
