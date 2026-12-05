| Topic | One-line answer |
| --- | --- |
| JDK / JRE / JVM | JDK = compiler and tools + runtime; JRE = JVM + core libraries; the JVM verifies, interprets and JIT-compiles hot bytecode. |
| Class loading | Bootstrap → platform → application loaders with parent delegation; then link (verify, prepare, resolve) and initialise. |
| OOP pillars | Encapsulation, abstraction, inheritance, polymorphism (overloading at compile time, overriding at run time). |
| Interface vs abstract class | Interface: contract, many per class, `default`/`static`/`private` methods, no state. Abstract class: state and constructors, one per class. |
| `equals` / `hashCode` | Equal objects must have equal hash codes; override both, or `HashSet` and `HashMap` treat equal objects as different. |
| `String` | Immutable, literals pooled, hash cached; `StringBuilder` in loops, `StringBuffer` only for synchronized access. |
| `==` vs `equals` | `==` compares references for objects; the `Integer` cache (-128 to 127) makes small boxed values look equal by accident. |
| `HashMap` internals | Bucket = `(n - 1) & (h ^ h >>> 16)`; a chain past 8 becomes a tree (table ≥ 64); resize when size > capacity × 0.75. |
| `ArrayList` vs `LinkedList` | `ArrayList`: O(1) `get`, cache-friendly, the default. `LinkedList`: O(n) `get`; use `ArrayDeque` for queues. |
| Concurrent maps | `ConcurrentHashMap` (per-bucket locking, lock-free reads, no nulls, atomic `merge`) beats `Hashtable` and `synchronizedMap` (one lock). |
| Fail-fast iterators | A `modCount` mismatch throws `ConcurrentModificationException`; use `Iterator.remove`, `removeIf` or a concurrent collection. |
| `Comparable` vs `Comparator` | `compareTo` = one natural order inside the class; `Comparator.comparing(...).thenComparing(...)` = any order from outside. |
| Exceptions | Checked = compiler-enforced and recoverable; unchecked = `RuntimeException`; try-with-resources closes in reverse and keeps suppressed exceptions. |
| `final` / `finally` / `finalize` | No reassign, override or extend; cleanup block that always runs; GC hook deprecated for removal, use try-with-resources or `Cleaner`. |
| Generics | Type arguments are erased at run time (no `new T()`); PECS: `? extends` to read, `? super` to write. |
| Streams | Source → lazy intermediate ops → one terminal op; single use; parallel only for large, CPU-bound, stateless work. |
| `Optional` | A return type for "maybe no result"; not for fields, parameters or collections; `orElseGet` for expensive defaults. |
| Lambdas | Implement a functional interface (one abstract method); capture only effectively final locals; method references are shorthand. |
| `Runnable` vs `Callable` | `run()` returns nothing; `call()` returns a value and can throw; submit to a bounded `ThreadPoolExecutor` and read the `Future`. |
| `volatile` vs `synchronized` | `volatile` = visibility and ordering; `synchronized` = mutual exclusion and visibility; atomics for counters. |
| Happens-before | Unlock → next lock, volatile write → read, `start()`, `join()`, executor submit → task → `Future.get()`. |
| Deadlock | Circular wait on locks; confirm with `jstack` or `jcmd Thread.print`; prevent with a global lock order or `tryLock` with a timeout. |
| `CompletableFuture` vs virtual threads | `CompletableFuture`: compose async stages on your own executor. Virtual threads (Java 21): plain blocking code, cheap per task. |
| JVM memory and GC | Stack per thread; shared heap (young + old) and metaspace (native); G1 is the default, ZGC for millisecond pauses. |
| `OutOfMemoryError` | Read the message, dump the heap on OOM, follow the MAT dominator tree, fix the leak before raising `-Xmx`. |
| Records, sealed, pattern `switch` | Records = immutable data; sealed = closed hierarchy; `switch` with record patterns is exhaustive with no `default` (Java 21). |
| Spring Boot auto-configuration | Starters bring the jars; `@Conditional*` classes in `AutoConfiguration.imports` create beans and back off when you define your own. |
| Dependency injection | Constructor injection with `final` fields; `@Component` for your classes, `@Bean` for third-party ones; beans are singletons by default. |
| REST and validation | `@Valid @RequestBody` record DTO, `201` + `Location`, `@RestControllerAdvice` returning `ProblemDetail`. |
| N+1 and `@Transactional` | Fix N+1 with `JOIN FETCH`, `@EntityGraph`, batch fetching or DTOs; `@Transactional` is proxy-based, so self-invocation skips it and checked exceptions commit. |
