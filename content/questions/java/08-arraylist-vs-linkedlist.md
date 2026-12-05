---
id: java-arraylist-vs-linkedlist
title: A teammate swapped an `ArrayList` for a `LinkedList` "for faster inserts" and the endpoint got slower. Why?
followUps:
  - q: When is `LinkedList` actually the better choice?
    a: >-
      Rarely. It wins only when you insert or remove in the middle of a large list through a `ListIterator` that is
      already positioned there, so no index walk is needed. For queues and stacks `ArrayDeque` is faster and uses less
      memory, and for almost everything else `ArrayList` wins because its storage is contiguous and cache-friendly.
  - q: How does `ArrayList` grow, and why pass an initial capacity?
    a: >-
      It starts with an empty array and allocates 10 slots on the first `add`. When full it grows by about 50%
      (`oldCapacity + (oldCapacity >> 1)`) and copies everything into the new array. If you know you will add 100,000
      items, `new ArrayList<>(100_000)` avoids the repeated copying and garbage.
  - q: Why does removing items from the front of a big `ArrayList` hurt?
    a: >-
      Each `remove(0)` shifts every remaining element one slot left with `System.arraycopy`, so draining a list from the
      front is O(n²) overall. Use `ArrayDeque.pollFirst()`, or `removeIf`, which compacts the array in a single pass.
difficulty: medium
tags: [collections, performance]
order: 8
answer: >-
  `ArrayList` is backed by an array, so `get(i)` is O(1), adding at the end is amortised O(1), and inserting in the
  middle shifts elements with a fast `System.arraycopy`. `LinkedList` is a doubly linked list: inserting is O(1) only
  once you already hold the node, but reaching index `i` means walking node by node, and every element carries an extra
  node object scattered across memory. The endpoint probably loops with `get(i)`, which turned an O(n) loop into
  O(n²), and even plain iteration is slower because of cache misses. I default to `ArrayList`, and to `ArrayDeque` for
  queues.
---

### Definition

| Operation | `ArrayList` | `LinkedList` |
| --- | --- | --- |
| `get(i)` | O(1) | O(n), walks from the nearer end |
| `add(e)` at the end | Amortised O(1) | O(1) |
| `add(i, e)` / `remove(i)` | O(n) shift, but a fast memory copy | O(n) to reach the index, then O(1) |
| Remove through an iterator | O(n) shift | O(1) |
| Memory per element | One reference in the array | A node object with three references (roughly 24 extra bytes) |
| CPU cache behaviour | Contiguous, prefetch-friendly | Nodes scattered across the heap |

`ArrayList` also implements the `RandomAccess` marker interface, which tells algorithms that index-based access is cheap. `LinkedList` does not.

### Real-life scenario

A report endpoint built a `LinkedList` of 20,000 orders "because we insert a lot" and then summed them with an index loop. Each `get(i)` walked up to 10,000 nodes, so one request did about 100 million node hops. Switching back to `ArrayList`, or just using a for-each loop, brought it from seconds to milliseconds.

### Example

```java title="SlowLoop.java"
List<Order> orders = new LinkedList<>(repository.findAll());

BigDecimal total = BigDecimal.ZERO;
for (int i = 0; i < orders.size(); i++) {
    total = total.add(orders.get(i).amount());   // O(i) walk on every call
}
```

```java title="FastLoop.java"
List<Order> orders = new ArrayList<>(repository.findAll());

BigDecimal total = BigDecimal.ZERO;
for (Order order : orders) {
    total = total.add(order.amount());
}
```

### Pitfalls

- Choosing `LinkedList` from Big-O tables alone. Constant factors and cache misses dominate at realistic sizes.
- Using `LinkedList` as a queue. `ArrayDeque` is the better `Deque` for both queue and stack use.
- Calling `list.remove(i)` inside an index loop over a large `ArrayList`. Use `removeIf`.
