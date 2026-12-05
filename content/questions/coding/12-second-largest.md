---
id: coding-second-largest
title: Given an array of numbers, return the second largest distinct value in one pass, or `null` if there isn't one.
alsoAsked: Find the second largest element
followUps:
  - q: Why not sort the array and take the second element?
    a: >-
      Sorting is O(n log n) instead of O(n), and in JavaScript `sort` mutates the array and compares as strings unless
      you pass a comparator. With duplicates such as `[20, 20, 10]`, the second element is still 20, so you would also
      need to skip equal values. The one-pass version handles all of this.
  - q: Why start `largest` and `secondLargest` at `-Infinity` and not 0?
    a: >-
      Starting at 0 breaks arrays of negative numbers: for `[-5, -2]` nothing beats 0, so you would get 0 instead of
      -5. `-Infinity` is smaller than every number, so the first real value always replaces it. The catch is that
      `-Infinity` also means not found, which is why the C++ version uses `std::optional`.
  - q: How would you generalise it to the k-th largest?
    a: >-
      Keep a min-heap of size k: push each number and pop the smallest whenever the heap grows past k, so the root is
      the k-th largest, in O(n log k) time and O(k) space. Quickselect averages O(n) but is O(n²) in the worst case
      and reorders the array. If the values must be distinct, remove duplicates with a `Set` first.
difficulty: easy
tags: [implementation, arrays]
order: 12
answer: >-
  Track `largest` and `secondLargest` in one pass. A new maximum pushes the old largest down to second place, and a
  value below the largest but above the second replaces the second. Duplicates of the largest are skipped, so
  `[5, 5, 5]` has no second largest. It is O(n) time and O(1) space.
note: >-
  The doc's C++ version used `INT_MIN` to mean “not found” and returned -1, which is wrong when the array legitimately
  contains `INT_MIN` or -1. It now returns `std::optional<int>`, empty when there is no second distinct value.
  The TypeScript version has the same weakness with `-Infinity` as its sentinel; an input that really contains
  `-Infinity` is ambiguous. Tracking `secondLargest` as `number | null` avoids it.
---

### Implementation

```ts
function findSecondLargest(arr: number[]): number | null {
  if (arr.length < 2) return null;

  let largest = -Infinity;
  let secondLargest = -Infinity;

  for (const num of arr) {
    if (num > largest) {
      secondLargest = largest;
      largest = num;
    } else if (num > secondLargest && num !== largest) {
      secondLargest = num;
    }
  }

  return secondLargest === -Infinity ? null : secondLargest;
}
```

### Usage

```ts
console.log(findSecondLargest([10, 5, 20, 8])); // 10
console.log(findSecondLargest([5, 5, 5]));      // null
```

### Real-life scenario

Finding the second highest score in an exam leaderboard.

### C++ version

Finds the second largest distinct number.

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

optional<int> secondLargest(vector<int>& arr) {
  optional<int> largest;
  optional<int> second;

  for (int num : arr) {
    if (!largest || num > *largest) {
      second = largest;
      largest = num;
    } else if (num < *largest && (!second || num > *second)) {
      second = num;
    }
  }

  return second;
}
```
