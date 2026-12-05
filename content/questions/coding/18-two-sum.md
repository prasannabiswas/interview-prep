---
id: coding-two-sum
title: Given an array `nums` and a `target`, return the indices of the two numbers that add up to `target`. Can you beat O(n²)?
alsoAsked: "Two Sum: find the indices of two numbers that add up to a target"
followUps:
  - q: Why check the map before inserting the current number?
    a: >-
      So a number is never paired with itself. For `[3, 2, 4]` with target 6, inserting 3 first would let index 0
      match its own complement and return `{0, 0}`. Checking first still handles real duplicates: for `[3, 3]`, the
      second 3 finds the first one's index.
  - q: What if the array is sorted?
    a: >-
      Use two pointers from both ends: if the sum is too small, move the left pointer right; if it is too large, move
      the right pointer left. That is O(n) time and O(1) extra space with no hash map. Sorting an unsorted array first
      costs O(n log n) and loses the original indices unless you sort value-index pairs.
  - q: What do you return when no pair exists, or when there are several?
    a: >-
      This version returns `{-1, -1}` when nothing matches, which the caller must check, and otherwise the first pair
      completed while scanning left to right. If the interviewer wants every pair, keep scanning instead of returning,
      and agree whether repeated values count once or once per index pair.
difficulty: medium
tags: [implementation, arrays, algorithms]
order: 18
answer: >-
  Walk the array once with a hash map from value to index. For each number, check whether `target - number` is
  already in the map; if it is, return both indices, otherwise store the current number. It is O(n) time and O(n)
  space, instead of O(n²) for checking every pair.
---

### Solution

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
  unordered_map<int, int> mp;

  for (int i = 0; i < nums.size(); i++) {
    int required = target - nums[i];

    if (mp.find(required) != mp.end()) {
      return {mp[required], i};
    }

    mp[nums[i]] = i;
  }

  return {-1, -1};
}
```

### Usage

```cpp title="C++"
vector<int> nums = {2, 7, 11, 15};
vector<int> ans = twoSum(nums, 9);

cout << "Two Sum Indexes: " << ans[0] << " " << ans[1] << endl;
```

Output:

```text
Two Sum Indexes: 0 1
```
