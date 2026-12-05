---
id: javascript-prototypes
title: How does JavaScript find `person1.sayHello` when the method isn't on the object itself, and why put methods on the prototype?
alsoAsked: What are prototypes?
followUps:
  - q: What's the difference between `__proto__` and `prototype`?
    a: >-
      `prototype` is a property of constructor functions and classes: it is the object that instances created with `new`
      will link to. `__proto__` is a legacy accessor for an object's own internal link, so `person1.__proto__ ===
      Person.prototype`. In modern code use `Object.getPrototypeOf` and `Object.create` instead of `__proto__`.
  - q: What does `Object.create(null)` give you, and why would you use it?
    a: >-
      An object whose prototype link is `null`, so it inherits nothing: no `toString`, no `constructor`, no
      `hasOwnProperty`. That makes it a safe dictionary for arbitrary keys such as user-supplied IDs, but you check keys
      with `Object.hasOwn`. For most key-value caches a `Map` is still the cleaner choice.
  - q: What is prototype pollution?
    a: >-
      When code merges untrusted JSON into an object with a naive recursive merge, a key like `__proto__` can end up
      adding properties to `Object.prototype`, which then appear on every object in the app. Defend against it by
      skipping `__proto__`, `constructor` and `prototype` keys, using `Map` or `Object.create(null)` for lookups, and
      keeping merge utilities up to date.
difficulty: medium
tags: [objects]
order: 19
answer: >-
  Every JavaScript object has an internal link to another object called its prototype, and the prototype allows
  objects to share methods. Instead of copying a method like `login()` into thousands of user objects, JavaScript keeps
  it in one shared prototype, which saves memory.
note: >-
  Almost every object has a prototype link; the exceptions are objects made with `Object.create(null)` and `Object.prototype` itself, whose prototype is `null`. Property lookup walks the chain until it finds the key or reaches `null`.
---

### Definition

Every JavaScript object has an internal link to another object called its prototype.

A prototype allows objects to share methods.

```ts
function Person(this: any, name: string) {
  this.name = name;
}

Person.prototype.sayHello = function (): void {
  console.log(`Hello, I am ${this.name}`);
};

const person1 = new (Person as any)("Surya");

person1.sayHello(); // Hello, I am Surya
```

### Real-life scenario

Suppose thousands of users need the same `login()` method. Instead of copying that method into every user object, JavaScript keeps it in one shared prototype.

This saves memory.
