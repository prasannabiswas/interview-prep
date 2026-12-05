---
id: javascript-prototypal-inheritance
title: Is `class Dog extends Animal` real classical inheritance? Explain what the prototype chain is doing underneath.
alsoAsked: Explain prototypal inheritance
followUps:
  - q: If you add a method to `animal` after creating `dog`, does `dog` get it?
    a: >-
      Yes. The prototype chain is a live link, not a copy, so the lookup happens at call time and `dog` sees anything
      added to `animal` later. The flip side is that changing a shared prototype affects every object that inherits from
      it, which is why patching built-ins like `Array.prototype` is avoided.
  - q: Why must a subclass constructor call `super()` before using `this`?
    a: >-
      In a derived class the object is created by the base class constructor, so `this` does not exist until `super()`
      has run, and touching it earlier throws a `ReferenceError`. If the subclass has no constructor of its own,
      JavaScript adds one that calls `super(...args)` for you.
  - q: Would you build a deep class hierarchy for something like user roles?
    a: >-
      Usually not. Deep chains get brittle, because a change in a base class ripples into every subclass, and real
      objects often need behaviour from two branches at once. Most front-end codebases prefer composition (small
      functions, hooks or objects combined together) and keep `extends` for shallow cases such as custom `Error`
      subclasses.
difficulty: medium
tags: [objects, senior]
order: 20
answer: >-
  Prototypal inheritance means one object can access methods and properties from another object through its prototype
  chain. For example, `Object.create(animal)` gives `dog` access to `eat` even though `dog` does not have it. JavaScript
  uses prototypes instead of classical inheritance internally, and the same idea can be written with `class` and
  `extends`.
---

### Definition

Prototypal inheritance means one object can access properties and methods from another object through the prototype chain.

```ts
const animal = {
  eat(): void {
    console.log("Eating");
  },
};

const dog = Object.create(animal);

dog.bark = function (): void {
  console.log("Barking");
};

dog.eat(); // Eating
dog.bark(); // Barking
```

Here, `dog` does not have `eat`, but it gets it from `animal`.

### Using class syntax

```ts
class Animal {
  eat(): void {
    console.log("Eating");
  }
}

class Dog extends Animal {
  bark(): void {
    console.log("Barking");
  }
}

const dogObj = new Dog();

dogObj.eat();
dogObj.bark();
```

### Real-life scenario

A payment user can inherit common user behavior like login/logout, while also having special payment methods.
