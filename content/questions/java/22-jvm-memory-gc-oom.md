---
id: java-jvm-memory-gc-oom
title: Pods keep dying with `OutOfMemoryError`. Walk me through JVM memory areas, how G1 or ZGC reclaims memory, and how you'd find the cause.
followUps:
  - q: The pod was OOMKilled (exit code 137) but the heap graph looked fine. How?
    a: >-
      The kernel killed the process because its total memory went over the container limit, and the heap is only part of
      that: metaspace, thread stacks, the JIT code cache, direct buffers and native libraries all add up. With `-Xmx`
      close to the limit there is no headroom. Size the heap with `-XX:MaxRAMPercentage` around 70–75% and use Native
      Memory Tracking (`-XX:NativeMemoryTracking=summary`, then `jcmd <pid> VM.native_memory`) to see the rest.
  - q: How can a garbage-collected language leak memory at all?
    a: >-
      The GC only frees objects that are unreachable. A Java leak is an object you no longer need that is still
      referenced from a GC root: a static map used as a cache with no eviction, a listener that is never unregistered,
      or a `ThreadLocal` never cleared on a pooled thread. The heap dump's path to GC roots shows who is holding it.
  - q: When would you choose ZGC over G1?
    a: >-
      G1 is the default and a good balance of throughput and pause time for most services. Choose ZGC when tail latency
      matters and pauses must stay around a millisecond whatever the heap size, such as trading, ad bidding or large
      in-memory caches, accepting somewhat more CPU overhead. On Java 21 enable it with `-XX:+UseZGC -XX:+ZGenerational`.
difficulty: hard
tags: [jvm, memory, senior]
order: 22
answer: >-
  Each thread has its own stack for frames and local variables, while all threads share the heap, where objects live,
  and metaspace, which holds class metadata in native memory. Collectors like G1 split the heap into a young
  generation, collected often because most objects die young, and an old generation for survivors. G1 works in regions
  towards a pause-time target, while ZGC does almost all its work concurrently to keep pauses around a millisecond. For
  an `OutOfMemoryError` I first read the exact message, such as heap space, metaspace or unable to create native thread,
  then check the GC logs and capture a heap dump with `-XX:+HeapDumpOnOutOfMemoryError`. In Eclipse MAT the dominator
  tree and the path to GC roots usually point at an unbounded cache or collection, and I fix that before raising
  `-Xmx`.
---

### Memory areas

| Area | Scope | Holds | Error when it runs out |
| --- | --- | --- | --- |
| Stack | Per thread | Frames: local variables, primitives, references, return addresses | `StackOverflowError`, usually runaway recursion |
| Heap | Shared | All objects and arrays: young generation (Eden plus two survivor spaces) and old generation | `OutOfMemoryError: Java heap space` |
| Metaspace | Shared, native memory | Class metadata; replaced PermGen in Java 8 | `OutOfMemoryError: Metaspace` |
| Code cache | Shared, native memory | Machine code from the JIT | JIT stops compiling and logs a warning |
| PC register, native stack | Per thread | Current instruction, frames of native methods | Rarely relevant |

### How generational GC works

1. New objects are allocated in **Eden**, very cheaply, through thread-local allocation buffers.
2. When Eden fills, a **minor GC** traces live objects from the GC roots (thread stacks, static fields, JNI references) and copies them to a survivor space. Everything left in Eden is reclaimed at once, which is why short-lived garbage is almost free.
3. Objects that survive enough minor GCs (an age of up to 15) are **promoted** to the old generation.
4. The old generation is marked concurrently and cleaned in mixed or full collections.

Because the GC traces reachability from roots, unreachable cycles are collected too; Java does not use reference counting.

| Collector | Flag | Pauses | Best for |
| --- | --- | --- | --- |
| Serial | `-XX:+UseSerialGC` | Stop-the-world, one thread | Tiny heaps; chosen automatically with one CPU or under about 1.8 GB of memory |
| Parallel | `-XX:+UseParallelGC` | Stop-the-world, many threads | Batch jobs where throughput beats latency |
| G1 (default since Java 9) | `-XX:+UseG1GC` | Short, aiming for `-XX:MaxGCPauseMillis` (200 ms by default) | Most services |
| ZGC | `-XX:+UseZGC -XX:+ZGenerational` on Java 21 | Around a millisecond, mostly concurrent | Latency-sensitive services, very large heaps |

### Diagnosing OutOfMemoryError

| Message | Usual cause | First move |
| --- | --- | --- |
| `Java heap space` | A leak, or a heap too small for the real working set | Heap dump, dominator tree |
| `GC overhead limit exceeded` | Heap nearly full; GC runs constantly and frees almost nothing | Same as above |
| `Metaspace` | Too many classes: class loader leaks on redeploy, runaway proxy generation | Class histogram, check class loaders |
| `unable to create native thread` | Too many threads, often an unbounded pool | Thread dump, cap the pools |
| `Direct buffer memory` | NIO or Netty direct buffers not released | Check buffer release, `-XX:MaxDirectMemorySize` |

```bash title="JVM flags and commands"
java -XX:MaxRAMPercentage=75 \
     -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps \
     '-Xlog:gc*:file=/logs/gc.log:time,uptime' \
     -jar app.jar

jcmd <pid> GC.class_histogram | head -20     # biggest classes by instance count and bytes
jcmd <pid> GC.heap_dump /dumps/live.hprof    # open in Eclipse MAT or VisualVM
jstat -gcutil <pid> 1000                     # old gen still climbing after each GC means a leak
```

### Real-life scenario

A reporting service cached generated PDFs in a static map "for speed". Each pod grew a little every day and died with `Java heap space` about once a week. The heap dump's dominator tree showed one `ConcurrentHashMap` retaining 70% of the heap. Replacing it with a cache that had a maximum size and an expiry time fixed it with no change to `-Xmx`.

```java title="ReportCache.java"
class ReportCache {
    private static final Map<String, byte[]> CACHE = new ConcurrentHashMap<>();

    byte[] render(String reportId) {
        return CACHE.computeIfAbsent(reportId, this::generatePdf);   // grows forever
    }
}
```

### Pitfalls

- Raising `-Xmx` first. A leak just takes longer to kill the pod.
- Calling `System.gc()` to "free memory". It only asks for a full GC and cannot free anything still referenced.
- Setting `-Xmx` equal to the container limit, which leaves no room for native memory.
