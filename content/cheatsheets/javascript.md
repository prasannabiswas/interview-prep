| Topic | One-line answer |
| --- | --- |
| Output-based questions | Execute synchronous code first, then Promise/microtasks, then `setTimeout`/macrotasks. |
| `var`, `let`, `const` | `var` is function-scoped. `let` and `const` are block-scoped. `const` cannot be reassigned. |
| Hoisting | Declarations are moved to the top. `var` becomes `undefined`; `let`/`const` are in temporal dead zone. |
| Closures | Inner function remembers variables from its outer function even after outer function ends. |
| Promises | Used for async operations. Has states: pending, fulfilled, rejected. |
| `async/await` | Cleaner way to handle Promises. `async` returns a Promise, `await` waits for Promise result. |
| Event loop | Manages async code. Sync code runs first, then microtasks, then macrotasks. |
| `this` keyword | In normal functions, `this` depends on caller. In arrow functions, `this` comes from surrounding scope. |
| `map` | Returns a new array by transforming each element. |
| `filter` | Returns a new array with elements that pass a condition. |
| `reduce` | Reduces array to a single value. |
| Shallow copy | Copies only first level. Nested objects still share reference. |
| Deep copy | Copies all nested levels. |
| Debounce | Runs function after user stops triggering it for a delay. |
| Throttle | Runs function at most once in a fixed time interval. |

**Output example**

```js
setTimeout(() => console.log("A"), 0);
Promise.resolve().then(() => console.log("B"));
console.log("C");
```

```text
C
B
A
```

| Quick revision | Remember |
| --- | --- |
| Hoisting | Declarations prepared before execution. |
| Closure | Function remembers outer scope. |
| Prototype | Object inherits from another object. |
| Shallow copy | First level only. |
| Deep copy | Nested copy too. |
| Memory leak | References not cleaned. |
| Debounce | Wait until user stops. |
| Throttle | Run at intervals. |
