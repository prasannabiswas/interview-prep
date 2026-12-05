---
id: javascript-this-keyword
title: How is `this` decided in JavaScript, and why does `user.greet` lose its `this` when you pass it somewhere as a callback?
alsoAsked: Explain the this keyword in JavaScript
followUps:
  - q: How do you fix the lost `this` when passing a method as a callback?
    a: >-
      Bind it with `user.greet.bind(user)`, wrap it in an arrow such as `() => user.greet()`, or, in a class, define the
      method as an arrow class field so `this` is fixed per instance. Each works because the call no longer depends on
      how the receiver invokes the function.
  - q: What is `this` inside a plain function call like `fn()`?
    a: >-
      It depends on strict mode. In strict mode, which includes ES modules and class bodies, `this` is `undefined`, so
      `this.name` throws a `TypeError`. In old sloppy-mode scripts it falls back to the global object (`window`), which
      silently reads or creates globals.
  - q: When several rules could apply, which one decides `this`?
    a: >-
      From highest priority: `new` binds `this` to the newly created object; `call`, `apply` or `bind` set it
      explicitly; a method call like `obj.fn()` uses `obj`; otherwise the default applies (`undefined` in strict mode).
      Arrow functions skip all of these and use the `this` of the scope they were written in, and a function returned by
      `bind` cannot be re-bound with another `bind` or `call`.
difficulty: medium
tags: [functions, objects]
order: 17
answer: >-
  `this` refers to the object that is calling the function, so in `user.greet()` it refers to `user`. In a normal
  function, the value of `this` depends on how the function is called, and a method passed somewhere else may lose its
  original owner. Arrow functions do not have their own `this`; they take `this` from their surrounding scope.
note: >-
  “The object calling the function” only covers method calls. `this` depends on how the function is called: a plain call gives `undefined` in strict mode and modules (the global object in sloppy scripts), `new` gives the new instance, `call`/`apply`/`bind` set it explicitly, and arrow functions inherit it from the enclosing scope.
---

### Definition

`this` refers to the object that is calling the function.

```ts
const user = {
  name: "Surya",
  greet() {
    console.log(this.name);
  },
};

user.greet(); // Surya
```

Here, `this` refers to `user`.

But in a normal standalone function:

```ts
function showThis(): void {
  console.log(this);
}
```

The value of `this` depends on how the function is called.

### Arrow function and `this`

Arrow functions do not have their own `this`. They take `this` from their surrounding scope.

```ts
const userObj = {
  name: "Surya",
  normalFunction() {
    console.log(this.name);
  },
  arrowFunction: () => {
    console.log(this);
  },
};
```

### Real-life scenario

Inside an object method, `this` is like saying “this current user/account/product.”

But if you pass the method somewhere else, it may lose its original owner.
