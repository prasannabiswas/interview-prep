---
id: coding-valid-parentheses
title: Given a string containing only `()`, `{}` and `[]`, return whether every bracket is closed by the same type in the correct order.
alsoAsked: Check for valid parentheses
followUps:
  - q: Why is a counter not enough, and when is it?
    a: >-
      A counter only checks that opens and closes balance, so it accepts `([)]`. With a single bracket type such as
      `()`, a counter is enough: increment on `(`, decrement on `)`, fail if it goes negative and require 0 at the
      end, which is O(1) space.
  - q: What happens if the string contains other characters, like `a(b)c`?
    a: >-
      This version treats every non-opening character as a closing bracket, so `a` hits the empty-stack check and the
      function returns false. To support any text, look each character up in a map of closing to opening brackets and
      skip anything that is neither an opener nor a closer.
  - q: How would you write it in JavaScript?
    a: >-
      Use an array as the stack and a lookup object `{ ')': '(', ']': '[', '}': '{' }`. If `char` is a key of the
      object, return false when `stack.pop() !== pairs[char]`, otherwise push it; popping an empty array returns
      `undefined`, which never matches, so the empty-stack case is covered. Return `stack.length === 0` at the end.
difficulty: medium
tags: [implementation, strings, algorithms]
order: 19
answer: >-
  Push every opening bracket onto a stack. For a closing bracket, the stack must not be empty and its top must be the
  matching opening bracket, which is then popped. The string is valid only if the stack is empty at the end. It is
  O(n) time and O(n) space, and it assumes the string contains only bracket characters.
---

### Solution

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

bool isValidParentheses(string s) {
  stack<char> st;

  for (char c : s) {
    if (c == '(' || c == '{' || c == '[') {
      st.push(c);
    } else {
      if (st.empty()) return false;

      char top = st.top();
      st.pop();

      if (c == ')' && top != '(') return false;
      if (c == '}' && top != '{') return false;
      if (c == ']' && top != '[') return false;
    }
  }

  return st.empty();
}
```

### Usage

```cpp title="C++"
cout << "Valid Parentheses: " << isValidParentheses("{[()]}") << endl;
```

Output (`cout` prints `true` as 1):

```text
Valid Parentheses: 1
```
