---
id: javascript-arrow-vs-normal-function
title: When would you use an arrow function instead of a regular function, and what do you give up?
alsoAsked: Difference between arrow function and normal function
followUps:
  - q: What goes wrong if you write an object method as an arrow function?
    a: >-
      The arrow takes `this` from the scope where the object literal is written, because an object literal does not
      create its own `this`. So `this` is not the object: it is `undefined` in a module, where `this.name` throws, or
      `window` in a classic script. Use method shorthand like `greet() {}` when the method needs the object.
  - q: Besides `this`, what else don't arrow functions have?
    a: >-
      They have no own `arguments` object (use rest parameters instead), no `prototype` property, cannot be called with
      `new`, and cannot be generators. `call`, `apply` and `bind` can still pass arguments to them, but cannot change
      their `this`.
  - q: In a class, should event handlers be arrow class fields or prototype methods?
    a: >-
      Arrow fields like `handleClick = () => {}` keep `this` bound when passed as callbacks, but every instance gets its
      own copy of the function, and because they are not on the prototype a subclass cannot call them through `super`
      and tests cannot spy on them via the prototype. Prototype methods are shared and overridable, but need `bind` or
      an arrow wrapper when passed around.
difficulty: easy
tags: [functions]
order: 18
answer: >-
  A normal function has its own `this` and can be used as a constructor. An arrow function has shorter syntax, does not
  have its own `this`, and cannot be used as a constructor. I use normal functions for object methods where `this`
  matters, and arrow functions for callbacks, array methods, and short functions.
note: >-
  Not every normal function can be a constructor: `function` declarations and expressions can, but method shorthand, async functions and generator functions throw a TypeError with `new`.
---

### Normal function

Has its own `this`.

```ts
function add(a: number, b: number): number {
  return a + b;
}
```

Can be used as constructor.

```ts
function User(this: { name: string }, name: string) {
  this.name = name;
}
```

### Arrow function

Does not have its own `this`.

```ts
const addArrow = (a: number, b: number): number => {
  return a + b;
};
```

Shorter syntax.

```ts
const square = (num: number): number => num * num;
```

Cannot be used as constructor.

### Real-life scenario

Use normal functions for object methods where `this` matters.

Use arrow functions for callbacks, array methods, and short functions.

```ts
const numbers = [1, 2, 3];

const doubled = numbers.map((num) => num * 2);
```
