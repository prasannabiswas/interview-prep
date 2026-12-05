---
id: coding-flatten-nested-array
title: Write a function that flattens an arbitrarily nested array like `[1, [2, [3, 4], 5], 6]` without using `Array.prototype.flat`.
alsoAsked: Flatten a nested array
followUps:
  - q: What is the built-in answer, and why would the interviewer still want your own?
    a: >-
      `arr.flat(Infinity)` flattens every level (ES2019), while plain `arr.flat()` flattens only one. Interviewers ask
      for a manual version to see how you handle recursion and depth, so mention `flat` first and then write the loop.
  - q: Can a very deep or very large input break your recursive version?
    a: >-
      Yes. Each nesting level adds a stack frame, so tens of thousands of levels throw `RangeError: Maximum call stack
      size exceeded`, and spreading a huge child array into `push(...)` can throw a `RangeError` too because every
      element becomes a function argument. An iterative version with an explicit stack avoids recursion: pop an item,
      push an array's elements back onto the stack, otherwise add the item to the result, and reverse the result at
      the end.
  - q: How would you support a `depth` argument like `flat(depth)`?
    a: >-
      Pass `depth` into the recursion and only recurse while `depth > 0`, calling `flattenArray(item, depth - 1)`;
      once it reaches 0, push nested arrays as they are. `flat()` defaults to a depth of 1, and `Infinity` flattens
      everything.
difficulty: medium
tags: [implementation, arrays, algorithms, typescript]
order: 4
answer: >-
  Loop over the array: when an item is itself an array, flatten it recursively and spread the result in, otherwise
  push the item. Each element is copied once per nesting level it sits in, so time is O(n × d) for n elements and
  depth d (effectively O(n) for shallow arrays), and space is O(n) for the result plus O(d) for the recursion.
---

### Implementation

```ts
type NestedArray<T> = Array<T | NestedArray<T>>;

function flattenArray<T>(arr: NestedArray<T>): T[] {
  const result: T[] = [];

  for (const item of arr) {
    if (Array.isArray(item)) {
      result.push(...flattenArray(item));
    } else {
      result.push(item);
    }
  }

  return result;
}
```

### Usage

```ts
const nested = [1, [2, [3, 4], 5], 6];

console.log(flattenArray(nested)); // [1, 2, 3, 4, 5, 6]
```

### Real-life scenario

Menu categories may have subcategories inside subcategories. Flattening helps show all items in a single list.

### C++ version

A `vector<vector<int>>` nests only one level, so two loops are enough.

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

vector<int> flattenVector(vector<vector<int>>& arr) {
  vector<int> result;

  for (auto& row : arr) {
    for (int num : row) {
      result.push_back(num);
    }
  }

  return result;
}
```
