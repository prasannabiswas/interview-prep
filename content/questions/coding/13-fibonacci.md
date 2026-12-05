---
id: coding-fibonacci
title: Return the first n Fibonacci numbers, then write a function for the nth one. What does the recursive version cost?
alsoAsked: Write a Fibonacci program
followUps:
  - q: How do you bring the recursive version down from O(2^n)?
    a: >-
      Memoize it: cache each `fibonacciNth(k)` in a `Map` or array and return the cached value before recursing, which
      makes it O(n) time and O(n) space. Bottom-up with two variables is better still, O(n) time and O(1) space, and
      has no recursion depth limit.
  - q: How large can n get before the results are wrong in JavaScript?
    a: >-
      F(78) = 8944394323791464 is the largest Fibonacci number below `Number.MAX_SAFE_INTEGER`; from F(79) on, results
      silently lose precision. Use `BigInt` values (`0n`, `1n`) for exact larger results. The C++ `long long` version
      is exact up to F(92) and overflows at F(93).
  - q: What do your functions return for 0 or a negative n?
    a: >-
      `fibonacci` returns an empty array for 0 or any negative n, because the loop never runs. `fibonacciNth` returns
      `n` itself for any `n <= 1`, so a negative input gives back a negative number instead of an error; validate the
      input and throw a `RangeError` if you want it to be strict.
difficulty: easy
tags: [implementation, algorithms]
order: 13
answer: >-
  Each number is the sum of the previous two. The iterative version keeps the last two numbers and pushes `first` n
  times, which is O(n) time and O(n) space for the result. The recursive nth version returns `n` when `n <= 1`,
  otherwise `fibonacciNth(n - 1) + fibonacciNth(n - 2)`; it is short but O(2^n) time because it recomputes the same
  values, which dynamic programming (memoization) avoids.
---

### Definition

Fibonacci series:

```text
0, 1, 1, 2, 3, 5, 8, 13...
```

Each number is the sum of the previous two.

### Iterative approach

```ts
function fibonacci(n: number): number[] {
  const result: number[] = [];

  let first = 0;
  let second = 1;

  for (let i = 0; i < n; i++) {
    result.push(first);

    const next = first + second;
    first = second;
    second = next;
  }

  return result;
}
```

Usage:

```ts
console.log(fibonacci(7));
// [0, 1, 1, 2, 3, 5, 8]
```

### Recursive nth Fibonacci

```ts
function fibonacciNth(n: number): number {
  if (n <= 1) return n;

  return fibonacciNth(n - 1) + fibonacciNth(n - 2);
}
```

Usage:

```ts
console.log(fibonacciNth(6)); // 8
```

### Real-life scenario

Fibonacci is used to teach recursion, dynamic programming, growth patterns, and sequence-based logic.

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

vector<long long> fibonacci(int n) {
  vector<long long> result;

  if (n <= 0) return result;

  result.push_back(0);

  if (n == 1) return result;

  result.push_back(1);

  for (int i = 2; i < n; i++) {
    result.push_back(result[i - 1] + result[i - 2]);
  }

  return result;
}
```
