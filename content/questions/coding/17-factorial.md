---
id: coding-factorial
title: Write a function that returns n! for a non-negative integer n. What do you return for negative input, and when does it overflow?
alsoAsked: Find the factorial of a number
followUps:
  - q: Why a loop and not recursion?
    a: >-
      `n <= 1 ? 1 : n * factorial(n - 1)` is shorter but uses O(n) call-stack space instead of O(1). With `long long`
      the value overflows at 21! long before the stack matters, but with big integers and n in the tens of thousands,
      recursion can overflow the stack, so the loop is the safer default.
  - q: How would you write it in JavaScript, and how far is it exact?
    a: >-
      The same loop works with numbers, but results are only guaranteed exact up to 18!, the last factorial below
      `Number.MAX_SAFE_INTEGER`; from 23! the values are actually rounded, and `factorial(171)` is `Infinity`. Use
      `BigInt` (`let ans = 1n` and `ans *= BigInt(i)`) for exact values of any size.
  - q: Is returning -1 for negative input a good design?
    a: >-
      It works as a sentinel because a real factorial is never negative, but callers can easily forget to check it.
      Throwing `std::invalid_argument` (or a `RangeError` in JavaScript), or returning `std::optional<long long>`,
      makes the error impossible to ignore. Note that 0! and 1! correctly return 1 because the loop never runs.
difficulty: easy
tags: [implementation, algorithms]
order: 17
answer: >-
  Multiply an accumulator by every number from 2 to n, and return -1 for negative input because factorial is not
  defined there. It is O(n) time and O(1) space. A `long long` overflows after 20!, so larger values need big-integer
  arithmetic.
---

### Solution

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

long long factorial(int n) {
  if (n < 0) return -1;

  long long ans = 1;

  for (int i = 2; i <= n; i++) {
    ans *= i;
  }

  return ans;
}
```
