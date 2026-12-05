---
id: coding-first-non-repeating-char
title: Given a string, return the first character that appears exactly once, or `null` if every character repeats. Aim for O(n).
alsoAsked: Find the first non-repeating character
followUps:
  - q: Why scan the string a second time instead of looping over the frequency object?
    a: >-
      The string's order decides what first means. A plain object lists integer-like keys such as `'1'` and `'2'` in
      ascending order before other keys, so looping over it returns `'1'` for the input `'21'` instead of `'2'`.
      Scanning the string again, or counting in a `Map`, which keeps insertion order, avoids that.
  - q: Does your solution handle emoji and other non-ASCII characters?
    a: >-
      The TypeScript version does, because `for...of` iterates a string by code point, so an emoji such as 😀 is one
      key. A classic `for` loop with `str[i]` would count each half of the surrogate pair separately. The C++ version
      works on single-byte `char`, so it is only correct for ASCII; UTF-8 text needs code-point-aware handling.
  - q: What if characters arrive as a stream and you must answer after each one?
    a: >-
      Keep counts in a `Map` plus a `Set` of candidates seen exactly once, in arrival order. When a character's count
      reaches 2, delete it from the candidates; the answer at any moment is the first value in the `Set`. Both
      structures keep insertion order and update in O(1) on average.
difficulty: easy
tags: [implementation, strings]
order: 8
answer: >-
  Count every character's frequency in one pass, then scan the string again and return the first character whose
  count is 1, or `null` if there is none. Two passes make it O(n) time, and the frequency map is O(k) space for k
  distinct characters.
note: >-
  The doc's C++ version returned `'#'` when every character repeats, which is ambiguous when `'#'` is itself the
  answer. It now returns `std::optional<char>`, empty when there is no such character (like `null` in TypeScript).
---

### Implementation

```ts
function firstNonRepeatingChar(str: string): string | null {
  const frequency: Record<string, number> = {};

  for (const char of str) {
    frequency[char] = (frequency[char] || 0) + 1;
  }

  for (const char of str) {
    if (frequency[char] === 1) {
      return char;
    }
  }

  return null;
}
```

### Usage

```ts
console.log(firstNonRepeatingChar("aabbcdd")); // c
console.log(firstNonRepeatingChar("aabb"));    // null
```

### Real-life scenario

Finding the first unique coupon code character, username pattern, or first unique event in a stream.

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

optional<char> firstNonRepeatingChar(string s) {
  unordered_map<char, int> freq;

  for (char c : s) {
    freq[c]++;
  }

  for (char c : s) {
    if (freq[c] == 1) {
      return c;
    }
  }

  return nullopt;
}
```
