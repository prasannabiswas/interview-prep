---
id: javascript-hoisting
title: Why does reading a `var` before its declaration give `undefined` while `let` throws, and which functions can you call early?
alsoAsked: What is hoisting?
followUps:
  - q: What happens if you call a function expression like `var greet = function () {}` before that line?
    a: >-
      You get `TypeError: greet is not a function`. Only the `var greet` binding is hoisted, with the value `undefined`;
      the function is assigned when that line runs. With `const greet = () => {}` you get a `ReferenceError` instead,
      because the binding is still in the Temporal Dead Zone.
  - q: Are classes hoisted?
    a: >-
      Class declarations behave like `let`: the name exists in its scope but sits in the Temporal Dead Zone, so `new
      User()` before `class User {}` throws a `ReferenceError`. That is why a class must be defined before any code that
      runs and uses it, even though function declarations further down can be called early.
  - q: Does `typeof` protect you from the Temporal Dead Zone?
    a: >-
      No. `typeof undeclaredName` safely returns `'undefined'` for a name that was never declared, but `typeof x` before
      `let x` in the same scope still throws a `ReferenceError`. The TDZ covers every kind of access, from the start of
      the block until the declaration line runs.
difficulty: medium
tags: [scope, senior]
order: 2
answer: >-
  Hoisting is JavaScript’s behavior of moving declarations to the top of their scope during the memory creation phase,
  before code execution. `var` is hoisted with `undefined`, while `let` and `const` are hoisted but stay in the
  Temporal Dead Zone, so they cannot be accessed before declaration. Function declarations are fully hoisted.
note: >-
  Nothing is physically moved. Before running a scope's code, the engine creates bindings for its declarations, which is why it looks as if they were lifted to the top.
---

### Definition

Hoisting means JavaScript moves declarations to the top of their scope during the memory creation phase before code execution. In other words, JavaScript prepares variable and function declarations before executing code.

### `var` hoisting

```ts
console.log(a); // undefined
var a = 10;
```

JavaScript internally treats it like:

```ts
var a;
console.log(a);
a = 10;
```

With `var`, the declaration is hoisted but the value is not.

### `let` and `const` hoisting

`let` and `const` are also hoisted, but they stay in the **Temporal Dead Zone** until the actual declaration line.

```ts
// console.log(x); // Error
let x = 10;
```

### Function hoisting

Function declarations are fully hoisted.

```ts
sayHello();

function sayHello(): void {
  console.log("Hello");
}
```

### Real-life scenario

Think of JavaScript preparing a guest list before an event starts. It knows `var a` exists, but does not know its value yet. For `let` and `const`, it knows they exist but does not allow access before their turn.
