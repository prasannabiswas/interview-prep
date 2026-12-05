---
id: java-fail-fast-iterators
title: Removing items inside a for-each loop throws `ConcurrentModificationException`. Why, and what are the safe ways to do it?
followUps:
  - q: Removing the second-to-last element inside a for-each loop does not throw. Why?
    a: >-
      After the removal `size` shrinks by one, so `hasNext()`, which checks `cursor != size`, returns false and the loop
      ends before `next()` gets a chance to compare `modCount`. The last element is silently skipped instead. That is why
      the docs call fail-fast behaviour best-effort and say you must not rely on it.
  - q: What is the difference between fail-safe and weakly consistent iterators?
    a: >-
      A copy-on-write iterator such as `CopyOnWriteArrayList`'s works on a snapshot of the array taken when the iterator
      was created, so it never sees later changes. A weakly consistent iterator such as `ConcurrentHashMap`'s walks the
      live structure, never throws, and may or may not reflect changes made after it started. "Fail-safe" is the
      informal name people use for both.
  - q: Can a `ConcurrentModificationException` happen with only one thread?
    a: >-
      Yes, and that is the usual case: modifying a collection while iterating it in the same thread, such as removing
      inside a for-each loop or calling a method that adds to the list being looped over. It is not a thread-safety
      mechanism and does not reliably detect races between threads.
difficulty: medium
tags: [collections]
order: 10
answer: >-
  A for-each loop uses the list's iterator. `ArrayList` keeps a `modCount` that changes on every structural change,
  and the iterator remembers the value it started with. When `list.remove()` changes it behind the iterator's back, the
  next `next()` call sees the mismatch and throws `ConcurrentModificationException`; that is fail-fast behaviour. The
  safe options are `Iterator.remove()`, `list.removeIf(...)`, building a new filtered list with a stream, or a
  concurrent collection such as `CopyOnWriteArrayList` or `ConcurrentHashMap`, whose iterators do not throw.
---

### Definition

| | Fail-fast | Fail-safe / weakly consistent |
| --- | --- | --- |
| Collections | `ArrayList`, `LinkedList`, `HashMap`, `HashSet` | `CopyOnWriteArrayList`, `ConcurrentHashMap`, `ConcurrentLinkedQueue` |
| Modification during iteration | Throws `ConcurrentModificationException` (best effort) | Never throws |
| Sees changes made mid-iteration | Not applicable, iteration aborts | Snapshot iterators: no. Weakly consistent: maybe |
| Cost | None | Copy-on-write copies the array on every write |

### Real-life scenario

A scheduled job looped over active sessions and removed the expired ones with `sessions.remove(key)`. It crashed with `ConcurrentModificationException` only on runs where something had actually expired. `sessions.values().removeIf(Session::isExpired)` fixed it in one line.

### Example

```java title="RemoveCancelled.java"
List<Order> orders = new ArrayList<>(repository.findAll());

for (Order o : orders) {
    if (o.isCancelled()) orders.remove(o);      // throws ConcurrentModificationException
}

Iterator<Order> it = orders.iterator();
while (it.hasNext()) {
    if (it.next().isCancelled()) it.remove();   // safe: the iterator updates its own count
}

orders.removeIf(Order::isCancelled);            // simplest, one pass

List<Order> active = orders.stream()
        .filter(o -> !o.isCancelled())
        .toList();                              // new unmodifiable list, original untouched
```

### Pitfalls

- Reaching for `CopyOnWriteArrayList` for a write-heavy list. Every write copies the whole array, so it only suits read-mostly data like listener lists.
- Assuming no exception means the code is correct. Removing the second-to-last element skips the last one without throwing.
- Iterating a map's `keySet()` and calling `map.remove()`. Use `map.entrySet().removeIf(...)` or the iterator's `remove()`.
