---
id: coding-character-frequency
title: Count how many times each character appears in a string and return the counts as an object, in a single pass.
alsoAsked: Count the frequency of characters in a string
followUps:
  - q: Would you use a plain object or a `Map` for the counts?
    a: >-
      For single characters both work. A `Map` keeps insertion order for every key, while a plain object lists
      integer-like keys such as `'1'` first, and when counting words an object breaks on inherited names like
      `constructor` unless you create it with `Object.create(null)`. If the caller needs a plain object,
      `Object.fromEntries(map)` converts it.
  - q: How would you make the count case-insensitive and skip spaces?
    a: >-
      Normalise inside the same loop: skip the character when `/\s/.test(char)` is true, and use `char.toLowerCase()`
      as the key. It stays a single O(n) pass.
  - q: How would you also return the most frequent character?
    a: >-
      Track the best character and its count while counting, and update them whenever a count goes above the current
      best, so no second pass is needed. Agree the tie rule first: with a strict `>`, the character that reached the
      top count first wins.
difficulty: easy
tags: [implementation, strings, objects]
order: 9
answer: >-
  Loop over the string once and increment a counter per character, using an object in TypeScript
  (`frequency[char] = (frequency[char] || 0) + 1`) or an `unordered_map` in C++. It is O(n) time and O(k) space for
  k distinct characters.
---

### Implementation

```ts
function countCharacterFrequency(str: string): Record<string, number> {
  const frequency: Record<string, number> = {};

  for (const char of str) {
    frequency[char] = (frequency[char] || 0) + 1;
  }

  return frequency;
}
```

### Usage

```ts
console.log(countCharacterFrequency("hello"));
```

Output:

```text
{
  h: 1,
  e: 1,
  l: 2,
  o: 1
}
```

### Real-life scenario

Used in analytics, search ranking, spam detection, and text processing.

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

unordered_map<char, int> characterFrequency(string s) {
  unordered_map<char, int> freq;

  for (char c : s) {
    freq[c]++;
  }

  return freq;
}
```
