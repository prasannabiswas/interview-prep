---
id: coding-remove-duplicates
title: Given an array with repeated values, return a new array with each value once, in the order it first appeared.
alsoAsked: Remove duplicates from an array
followUps:
  - q: How would you remove duplicate objects, for example users with the same `id`?
    a: >-
      `Set` compares objects by reference, so two separate objects with the same `id` both stay. Track keys instead:
      keep a `Set` of seen ids and push a user only if its id is not in it yet, which is still O(n). `[...new
      Map(users.map((u) => [u.id, u])).values()]` also works, but it keeps the last duplicate's data in the first
      one's position.
  - q: How does `[...new Set(arr)]` treat `NaN`, `0` and `-0`?
    a: >-
      `Set` uses SameValueZero, so all `NaN` values count as one and `0` and `-0` count as the same value. The manual
      version gives the same result because `includes` uses the same rule, but an `indexOf` check would keep every
      `NaN`, since `NaN !== NaN`.
  - q: Can you do it in place, without a second array?
    a: >-
      For a sorted array, yes: keep a write pointer, copy each value that differs from the last kept one forward, then
      set `arr.length` to the write pointer, which is O(n) time and O(1) extra space. For an unsorted array you still
      need a `Set` to remember what you have seen, or you sort first at O(n log n) and lose the original order.
difficulty: easy
tags: [implementation, arrays]
order: 5
answer: >-
  Spread a `Set` back into an array: `[...new Set(arr)]` keeps the first occurrence of each value in order, in O(n)
  time and O(n) space. The manual approach pushes an item only if `result.includes(item)` is false, which is O(n²)
  because `includes` scans the result every time. The C++ version tracks seen values in an `unordered_set`, which is
  O(n) on average.
---

### Using `Set`

```ts
function removeDuplicates<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}
```

Usage:

```ts
console.log(removeDuplicates([1, 2, 2, 3, 3, 4]));
// [1, 2, 3, 4]
```

### Manual approach

```ts
function removeDuplicatesManual<T>(arr: T[]): T[] {
  const result: T[] = [];

  for (const item of arr) {
    if (!result.includes(item)) {
      result.push(item);
    }
  }

  return result;
}
```

### Real-life scenario

A user may select the same tag multiple times. You store only unique tags.

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

vector<int> removeDuplicates(vector<int>& arr) {
  unordered_set<int> seen;
  vector<int> result;

  for (int num : arr) {
    if (seen.find(num) == seen.end()) {
      seen.insert(num);
      result.push_back(num);
    }
  }

  return result;
}
```
