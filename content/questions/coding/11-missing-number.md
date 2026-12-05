---
id: coding-missing-number
title: An array holds the numbers 1 to n with exactly one missing. Find the missing number in O(n) time and O(1) extra space.
alsoAsked: Find the missing number in an array
followUps:
  - q: Can the sum overflow, and what would you use instead?
    a: >-
      In JavaScript the sums are exact only while they stay below `Number.MAX_SAFE_INTEGER` (2^53 − 1), which covers n
      up to about 134 million; with a 32-bit `int`, `n * (n + 1)` overflows once n passes about 46,000. XOR avoids
      overflow entirely: XOR every number from 1 to n with every array element, the pairs cancel, and the missing
      value is what remains.
  - q: What if the input might have duplicates or more than one missing number?
    a: >-
      The sum trick then silently returns a wrong value, because it only works when exactly one number is missing. Put
      the values in a `Set` (or a boolean array of size n + 1) and scan 1 to n for every absent value, which is O(n)
      time and O(n) space and finds all missing numbers.
  - q: What changes if the range is 0 to n, as in LeetCode's Missing Number problem?
    a: >-
      The array then holds n of the n + 1 values, so n is simply `arr.length`, and the expected sum is still `n * (n +
      1) / 2` because adding 0 changes nothing. You derive n from the length instead of passing it in.
difficulty: easy
tags: [implementation, arrays, algorithms]
order: 11
answer: >-
  For numbers from 1 to n with one missing, the expected sum is `n * (n + 1) / 2`. Subtract the actual sum of the
  array, and the difference is the missing number. It is O(n) time and O(1) extra space.
---

### Assumption

Numbers are from `1` to `n` and one number is missing.

### Implementation

```ts
function findMissingNumber(arr: number[], n: number): number {
  const expectedSum = (n * (n + 1)) / 2;
  const actualSum = arr.reduce((sum, num) => sum + num, 0);

  return expectedSum - actualSum;
}
```

### Usage

```ts
console.log(findMissingNumber([1, 2, 4, 5], 5)); // 3
```

### Real-life scenario

If invoice numbers should be continuous and one invoice number is missing, this logic helps detect it.
