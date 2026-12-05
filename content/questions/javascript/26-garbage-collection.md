---
id: javascript-garbage-collection
title: Your single-page app gets slower the longer it stays open. How does garbage collection decide what to free, and what usually leaks?
alsoAsked: Explain how garbage collection works in JS
followUps:
  - q: How would you confirm a memory leak in Chrome DevTools?
    a: >-
      In the Memory panel, take a heap snapshot, repeat the suspect action a few times (open and close a modal, switch
      routes), take another and compare them. Objects whose count keeps growing are the leak, and the retainers view
      shows which reference keeps them alive. Filter for "Detached" to find DOM nodes that were removed from the page
      but are still referenced from JavaScript.
  - q: Two objects reference each other but nothing else references them. Is that a leak?
    a: >-
      No. Modern engines use mark-and-sweep: they start from the roots (globals and the current call stack), mark
      everything reachable, and free the rest, so an unreachable cycle is collected. Cycles were only a problem for old
      reference-counting collectors, such as the DOM in early Internet Explorer.
  - q: When would you use a `WeakMap` instead of a `Map` for a cache?
    a: >-
      When the keys are objects whose lifetime you don't control, such as DOM nodes. A `WeakMap` holds its keys weakly,
      so once the key object is unreachable elsewhere its entry can be collected, while a `Map` keeps both key and value
      alive for as long as the map lives. The trade-off is that a `WeakMap` cannot be iterated or sized.
difficulty: hard
tags: [memory, performance]
order: 26
answer: >-
  Garbage collection is the process where JavaScript automatically frees memory that is no longer needed. It is based
  on reachability: JavaScript keeps values that are reachable from active references, and anything that cannot be
  reached becomes garbage. It is automatic, but developers must avoid keeping unnecessary references, such as global
  variables, forgotten timers, event listeners that are not removed, large caches, and closures keeping old data alive,
  because those cause memory leaks.
---

### Definition

Garbage collection is the process where JavaScript automatically frees memory that is no longer needed.

When you create objects, arrays, or functions, memory is allocated.

```ts
let user: { name: string } | null = {
  name: "Surya",
};

user = null;
```

After `user = null`, the object `{ name: "Surya" }` has no reference pointing to it. JavaScript can remove it from memory.

### Main idea: reachability

JavaScript keeps values that are reachable from active references.

If something cannot be reached anymore, it becomes garbage.

```ts
function createUser(): void {
  const user = {
    name: "Surya",
  };

  console.log(user.name);
}

createUser();
```

After the function finishes, `user` is no longer needed, so it can be cleaned.

### Common memory leak example

```ts
const users: object[] = [];

function addUser(): void {
  users.push({
    name: "User",
    data: new Array(100000).fill("data"),
  });
}
```

If you keep pushing into the global `users` array and never remove data, the garbage collector cannot clean it because references still exist.

### Real-life scenario

Imagine a hotel room.

If a guest checks out and gives back the key, the room can be cleaned and reused.

But if the system still shows the guest as checked in, the room cannot be cleaned.

That is memory leakage.

### Common causes of memory leaks

1. Global variables holding unnecessary data.
2. Forgotten timers.
3. Event listeners not removed.
4. Large caches without cleanup.
5. Closures keeping old data alive.

Example with event listener cleanup:

```ts
function attachListener(button: HTMLButtonElement): void {
  const handleClick = (): void => {
    console.log("Clicked");
  };

  button.addEventListener("click", handleClick);

  // Later cleanup
  button.removeEventListener("click", handleClick);
}
```

Garbage collection is automatic, but developers must avoid keeping unnecessary references.
