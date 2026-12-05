| Problem | Approach |
| --- | --- |
| `Array.prototype.map` | Loop, call `callback.call(thisArg, value, index, array)`, store results in a new array. O(n) time, O(n) space. |
| Debounce | Clear the previous timer and start a new `setTimeout` on every call; only the final call runs. O(1) per call. |
| Throttle | A `canRun` flag lets one call through, then a `setTimeout` re-opens it after `limit` ms. No trailing call. |
| Flatten nested array | Recurse into items that are arrays, push the rest. O(n × d) time, O(n) space. |
| Remove duplicates | `[...new Set(arr)]` in O(n); the manual `includes` check is O(n²). |
| Reverse a string | Loop from the last index and append, or swap with two pointers. O(n). |
| Palindrome | Lower-case, strip non-alphanumerics, compare with two pointers moving inward. O(n). |
| First non-repeating character | Count frequencies, then return the first character with count 1. O(n) time, O(k) space. |
| Character frequency | One pass, increment `frequency[char]`. O(n) time, O(k) space. |
| Merge two sorted arrays | Two pointers, push the smaller, then append the leftovers. O(n + m). |
| Missing number (1 to n) | `n * (n + 1) / 2` minus the actual sum. O(n) time, O(1) space. |
| Second largest | One pass tracking `largest` and `secondLargest`, skipping duplicates of the largest. O(n), O(1). |
| Fibonacci | Iterative with two variables is O(n); naive recursion is O(2^n). |
| Fetch and transform | `await fetch`, check `response.ok`, `map` the API shape into the UI shape, return `[]` on error. |
| Filter/search users | Lower-case the keyword once, `filter` by `name`/`email` `includes`. O(n). |
| User search component | Search text in `useState`, controlled input, derive the filtered list during render, `key={user.id}`. |
| Factorial | Multiply from 2 to n. O(n); `long long` overflows after 20!. |
| Two Sum | Hash map of value → index; look up `target - num` before storing. O(n) time, O(n) space. |
| Valid parentheses | Push openers on a stack; each closer must match the popped top; valid if the stack ends empty. O(n). |
| Sort students by marks | `sort` with a comparator `a.marks > b.marks` for descending order. O(n log n). |
