---
id: coding-reverse-string
title: Reverse a string without using `reverse()` or other array helpers. What is the time and space complexity of your loop?
alsoAsked: Reverse a string without built-in methods
followUps:
  - q: What does your loop return for a string with emoji, like `'hi👋'`?
    a: >-
      It breaks the emoji. `str[i]` reads UTF-16 code units, and 👋 is a surrogate pair, so reversing swaps its two
      halves into an invalid sequence; `str.split('')` has the same problem. `Array.from(str)` or `[...str]` splits by
      code point and keeps such emoji whole, while multi-code-point emoji like flags or family sequences need
      `Intl.Segmenter` with `granularity: 'grapheme'`.
  - q: Can you reverse a string in place in JavaScript, like the C++ version does?
    a: >-
      No. JavaScript strings are immutable, so every approach builds a new string. The C++ version can swap characters
      because `std::string` is mutable, and it takes `s` by value, so it reverses its own copy. The closest JavaScript
      equivalent is copying into an array with `Array.from(str)`, swapping with two pointers and joining, which still
      uses O(n) extra space.
  - q: How would you reverse the order of words instead, so `'I love JS'` becomes `'JS love I'`?
    a: >-
      Trim, split on whitespace, reverse and join with one space: `str.trim().split(/\s+/).reverse().join(' ')`.
      Splitting on `\s+` after trimming handles leading, trailing and repeated spaces. It is O(n) time and O(n) space.
difficulty: easy
tags: [implementation, strings]
order: 6
answer: >-
  Without `reverse()`, loop from the last index down to 0 and append each character to a new string. It is O(n) time
  and O(n) space for the new string. The C++ version uses two pointers, `left` and `right`, swapping characters as they
  move toward the middle.
---

### Implementation

Without using `reverse()`:

```ts
function reverseString(str: string): string {
  let reversed = "";

  for (let i = str.length - 1; i >= 0; i--) {
    reversed += str[i];
  }

  return reversed;
}
```

### Usage

```ts
console.log(reverseString("hello")); // olleh
```

### Real-life scenario

Useful for understanding loops and string manipulation in interviews.

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

string reverseString(string s) {
  int left = 0, right = s.size() - 1;

  while (left < right) {
    swap(s[left], s[right]);
    left++;
    right--;
  }

  return s;
}
```
