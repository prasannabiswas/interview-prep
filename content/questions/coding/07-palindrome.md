---
id: coding-palindrome
title: Write `isPalindrome(str)` that ignores case, spaces and punctuation, so `'Was it a car or a cat I saw?'` returns `true`.
alsoAsked: Check if a string is a palindrome
followUps:
  - q: Why not just compare the cleaned string with its reverse?
    a: >-
      `cleaned === cleaned.split('').reverse().join('')` is correct and readable, but it builds an array and a second
      string and always processes the whole input. Two pointers stop at the first mismatch and need no copy beyond the
      cleaned string, which is why they are the usual answer once space comes up.
  - q: Can you make it O(1) extra space?
    a: >-
      Skip the cleaned copy and run the two pointers on the original string: move `left` forward and `right` backward
      past anything that is not a letter or digit, then compare the lower-cased pair. That keeps O(n) time with O(1)
      extra space.
  - q: What does `/[^a-z0-9]/` do with accented or non-English text?
    a: >-
      It deletes those letters, so `'Ésé'` becomes `'s'` and a word written only in Cyrillic becomes an empty string,
      which returns `true`. For non-English input, keep every letter and digit with `/[^\p{L}\p{N}]/gu`, and run the
      pointers over `Array.from(cleaned)` so characters outside the Basic Multilingual Plane are compared whole.
difficulty: easy
tags: [implementation, strings]
order: 7
answer: >-
  A palindrome reads the same forward and backward. Lower-case the string, remove non-alphanumeric characters, then
  compare characters with two pointers moving inward from both ends and return `false` on the first mismatch. It is
  O(n) time and O(n) space for the cleaned copy. The C++ version uses the same two pointers but compares the string
  as-is, without lower-casing or removing symbols.
---

### Definition

A palindrome reads the same forward and backward.

### Implementation

```ts
function isPalindrome(str: string): boolean {
  const cleaned = str.toLowerCase().replace(/[^a-z0-9]/g, "");

  let left = 0;
  let right = cleaned.length - 1;

  while (left < right) {
    if (cleaned[left] !== cleaned[right]) {
      return false;
    }

    left++;
    right--;
  }

  return true;
}
```

### Usage

```ts
console.log(isPalindrome("madam")); // true
console.log(isPalindrome("hello")); // false
```

### Real-life scenario

Palindrome checking is common in validation, puzzle apps, and interview string problems.

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

bool isPalindrome(string s) {
  int left = 0, right = s.size() - 1;

  while (left < right) {
    if (s[left] != s[right]) {
      return false;
    }

    left++;
    right--;
  }

  return true;
}
```
