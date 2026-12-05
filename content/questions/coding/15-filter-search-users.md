---
id: coding-filter-search-users
title: Given a list of users, return everyone whose name or email contains a search keyword, ignoring case.
alsoAsked: Filter or search a list of users
followUps:
  - q: What does your function return for an empty or whitespace-only keyword?
    a: >-
      For an empty keyword it returns every user, because every string includes `''`, which is usually the right
      no-filter behaviour. A keyword like `'  '` only matches users whose name or email contains two spaces, so trim
      the keyword first and return the full list when it is empty.
  - q: How would you keep it fast for 50,000 users searched on every keystroke?
    a: >-
      Debounce the input so filtering runs after the user pauses, and precompute a lower-cased search string per user
      once instead of calling `toLowerCase` on every comparison. If it is still slow, move search to the server with
      pagination, or virtualise the result list, since rendering thousands of rows usually costs more than the filter.
  - q: How would you make `jose` match José?
    a: >-
      Strip accents from both sides before comparing: `str.normalize('NFD').replace(/\p{Diacritic}/gu, '')`, then
      lower-case. `Intl.Collator` with `sensitivity: 'base'` also treats `e` and `é` as equal, but it compares whole
      strings, not substrings.
difficulty: easy
tags: [implementation, arrays, strings, typescript]
order: 15
answer: >-
  Lower-case the keyword once, then `filter` the users whose lower-cased name or email includes it, so the search is
  case-insensitive. It is one pass over the n users (O(n) substring checks) and returns a new array of matches. The C++
  version loops over the users and keeps those whose name contains the keyword (`find` is not `string::npos`).
---

### Definition

This may appear in a front-end coding test.

### Implementation

```ts
type User = {
  id: number;
  name: string;
  email: string;
};

function searchUsers(users: User[], keyword: string): User[] {
  const lowerKeyword = keyword.toLowerCase();

  return users.filter((user) => {
    return (
      user.name.toLowerCase().includes(lowerKeyword) ||
      user.email.toLowerCase().includes(lowerKeyword)
    );
  });
}
```

### Usage

```ts
const users: User[] = [
  { id: 1, name: "Rahul Sharma", email: "rahul@example.com" },
  { id: 2, name: "Priya Mehta", email: "priya@example.com" },
  { id: 3, name: "Amit Verma", email: "amit@example.com" },
];

console.log(searchUsers(users, "priya"));
```

### C++ version

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

struct User {
  string name;
  int age;
};

vector<User> searchUsersByName(vector<User>& users, string keyword) {
  vector<User> result;

  for (const User& user : users) {
    if (user.name.find(keyword) != string::npos) {
      result.push_back(user);
    }
  }

  return result;
}
```
