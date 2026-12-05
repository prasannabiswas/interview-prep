---
id: coding-merge-sorted-arrays
title: Given two arrays already sorted in ascending order, merge them into one sorted array in O(n + m) without calling `sort()`.
alsoAsked: Merge two sorted arrays
followUps:
  - q: Why not just `[...a, ...b].sort((x, y) => x - y)`?
    a: >-
      It is shorter but O((n + m) log(n + m)), and it ignores the fact that both inputs are already sorted. The
      two-pointer merge is linear and is the same step merge sort uses. Also, `sort()` without a comparator compares
      numbers as strings, so `[10, 9].sort()` stays `[10, 9]`.
  - q: Can you merge in place, as in LeetCode's Merge Sorted Array problem?
    a: >-
      If the first array has empty slots at the end for the second, fill it from the back: compare the largest
      remaining elements, write the bigger one into the last free slot and move that pointer left. Nothing is
      overwritten before it is read, so it is O(n + m) time and O(1) extra space.
  - q: Why does the comparison use `<=` and not `<`?
    a: >-
      When two values are equal, `<=` takes the one from the first array first, so equal elements keep their original
      relative order and the merge is stable. That matters when you merge objects sorted by one field, such as
      transactions with the same amount.
difficulty: medium
tags: [implementation, arrays, algorithms]
order: 10
answer: >-
  Use two pointers, one per array: push the smaller current element and move that pointer forward, then append
  whatever is left in either array. Every element is visited once, so it is O(n + m) time and O(n + m) space for the
  merged result.
---

### Implementation

```ts
function mergeSortedArrays(arr1: number[], arr2: number[]): number[] {
  const result: number[] = [];

  let i = 0;
  let j = 0;

  while (i < arr1.length && j < arr2.length) {
    if (arr1[i] <= arr2[j]) {
      result.push(arr1[i]);
      i++;
    } else {
      result.push(arr2[j]);
      j++;
    }
  }

  while (i < arr1.length) {
    result.push(arr1[i]);
    i++;
  }

  while (j < arr2.length) {
    result.push(arr2[j]);
    j++;
  }

  return result;
}
```

### Usage

```ts
console.log(mergeSortedArrays([1, 3, 5], [2, 4, 6]));
// [1, 2, 3, 4, 5, 6]
```

### Real-life scenario

Combining two sorted lists of transactions by amount or two sorted search result pages.

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

vector<int> mergeSortedArrays(vector<int>& a, vector<int>& b) {
  vector<int> result;
  int i = 0, j = 0;

  while (i < a.size() && j < b.size()) {
    if (a[i] <= b[j]) {
      result.push_back(a[i]);
      i++;
    } else {
      result.push_back(b[j]);
      j++;
    }
  }

  while (i < a.size()) {
    result.push_back(a[i]);
    i++;
  }

  while (j < b.size()) {
    result.push_back(b[j]);
    j++;
  }

  return result;
}
```
