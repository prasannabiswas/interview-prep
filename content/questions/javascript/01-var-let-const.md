---
id: javascript-var-let-const
title: How do `var`, `let` and `const` differ in scope and reassignment, and why can you still mutate a `const` object?
alsoAsked: Explain var, let, and const
followUps:
  - q: What does a `for (var i = 0; i < 3; i++)` loop with `setTimeout(() => console.log(i))` inside print, and how does `let` fix it?
    a: >-
      It prints `3` three times. `var` creates one function-scoped `i` that every callback closes over, and the loop has
      finished by the time the timers fire. With `let`, each iteration gets a fresh binding of `i`, so the callbacks
      print `0`, `1` and `2`.
  - q: If `const` doesn't make an object immutable, how do you actually stop it being changed?
    a: >-
      `Object.freeze(obj)` blocks adding, removing or reassigning its own properties, but it is shallow, so nested
      objects stay mutable unless you freeze them too. TypeScript's `readonly` and `as const` only protect you at
      compile time, not at runtime. In React code the usual answer is simply never to mutate and always create a new
      object.
  - q: Is there any practical difference between a top-level `var` and a top-level `let` in a browser script?
    a: >-
      Yes. In a classic (non-module) script, a top-level `var` becomes a property of `window`, so it can clash with
      other scripts or browser globals, while a top-level `let` or `const` is global but not a `window` property. In ES
      modules neither leaks, because each module has its own scope. Redeclaring a `let` in the same scope is also a
      `SyntaxError`, whereas `var` silently allows it.
difficulty: easy
tags: [scope]
order: 1
answer: >-
  `var`, `let`, and `const` are used to declare variables, but they behave differently in scope, reassignment, and
  hoisting. `var` is function-scoped, not block-scoped. `let` and `const` are block-scoped. `let` can be reassigned,
  but `const` cannot be reassigned, although the internal values of a `const` object or array can still change.
---

### Definition

`var`, `let`, and `const` are used to declare variables, but they behave differently in scope, reassignment, and hoisting.

### `var`

`var` is **function-scoped**, not block-scoped.

```ts
function testVar(): void {
  if (true) {
    var name = "Surya";
  }

  console.log(name); // Works
}
```

Even though `name` is declared inside `if`, it is accessible outside because `var` ignores block scope.

#### Real-life scenario

Imagine an office where a notice is placed inside one room, but everyone in the whole office can access it. That is how `var` behaves inside a function.

### `let`

`let` is **block-scoped** and can be reassigned.

```ts
function testLet(): void {
  let count = 1;
  count = 2;

  if (true) {
    let message = "Hello";
    console.log(message);
  }

  // console.log(message); // Error: message is not accessible here
}
```

#### Real-life scenario

A temporary token inside an OTP verification block should not be available outside that block. `let` is good for values that change but should stay limited to a scope.

### `const`

`const` is also **block-scoped**, but the variable cannot be reassigned.

```ts
const userName = "Surya";

// userName = "Rahul"; // Error
```

But for objects and arrays, internal values can still change.

```ts
const user = {
  name: "Surya",
  age: 25,
};

user.age = 26; // Allowed

// user = { name: "Rahul", age: 30 }; // Not allowed
```

#### Real-life scenario

A user object may stay the same user reference, but its profile fields can update.
