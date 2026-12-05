---
id: java-jdk-jre-jvm
title: Walk me through what happens between `javac Main.java` and your code running hot in production. Where do the JDK, JRE and JVM fit?
followUps:
  - q: If the JVM is platform-specific, why is Java called platform independent?
    a: >-
      Because the compiled artifact is platform independent. `javac` produces the same bytecode on every OS, and each
      platform ships its own JVM that understands that bytecode. You build the `.jar` once and run it on Linux, Windows
      or macOS without recompiling.
  - q: What is the parent delegation model in class loading, and why does it exist?
    a: >-
      A class loader first asks its parent to load a class and only loads it itself if the parent cannot. That way
      `java.lang.String` always comes from the bootstrap loader, so application code cannot replace core classes. A
      class is identified by its name plus the loader that defined it, which is why the same class loaded by two
      loaders causes confusing `ClassCastException`s in app servers and plugin systems.
  - q: Why is a Java service slower for the first few minutes after a deployment?
    a: >-
      The JVM starts by interpreting bytecode and only JIT-compiles methods once profiling shows they are hot, so early
      requests run slower code and also pay class-loading costs. Teams warm up with synthetic traffic before taking real
      load, use Class Data Sharing to speed up startup, or compile ahead of time with GraalVM native image when startup
      matters more than peak throughput.
difficulty: easy
tags: [jvm]
order: 1
answer: >-
  The JDK is the development kit: the compiler, tools like `jar`, `jcmd` and `jshell`, plus a runtime. The JRE is the
  runtime part, the JVM plus the core class libraries, and the JVM is the engine that actually runs bytecode. `javac`
  compiles source into platform-independent `.class` bytecode. At run time the JVM loads classes on demand, verifies
  them, interprets the bytecode and JIT-compiles the hot methods to native code, while the garbage collector manages
  memory.
---

### Definition

| Piece | What it contains | Who needs it |
| --- | --- | --- |
| JVM | Class loaders, bytecode verifier, interpreter, JIT compilers, garbage collector | Anything that runs Java |
| JRE | JVM + core libraries (`java.lang`, `java.util`, …) | Running an app. Since Java 11 Oracle no longer ships a separate JRE; `jlink` builds a trimmed runtime, and some vendors still offer JRE builds |
| JDK | JRE + `javac`, `jar`, `javadoc`, `jcmd`, `jshell`, `jlink`, … | Developers and build servers |

### How the code runs

1. **Compile**: `javac` turns `.java` source into `.class` files containing bytecode, an instruction set for the JVM rather than for any real CPU.
2. **Load**: the first time a class is used, a class loader finds it. Loaders form a chain: *bootstrap* (core JDK classes) → *platform* → *application* (your classpath), and each asks its parent first.
3. **Link**: the bytecode is *verified* (valid jumps, correct operand types, no way to corrupt the JVM), static fields get default values (*prepare*), and symbolic references are resolved.
4. **Initialise**: static initialisers and static field assignments run, once per class.
5. **Execute**: the interpreter starts immediately while the JVM counts method calls and loop iterations. Hot code is compiled by the fast C1 compiler, then by the optimising C2 compiler (tiered compilation), with inlining, escape analysis and dead-code removal.
6. **Manage memory**: objects live on the heap, and the garbage collector reclaims the ones that are no longer reachable.

### Real-life scenario

A Spring Boot service is built once in CI into a fat `.jar`. The same jar runs on a developer's Mac and in a Linux container in production, because only the JVM is platform-specific. After each deploy, latency is higher for the first minute or two until the JIT has compiled the hot request paths, which is why the readiness probe waits for a warm-up.

### Example

```java title="Main.java"
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, " + (args.length > 0 ? args[0] : "JVM"));
    }
}
```

```bash title="Terminal"
javac Main.java          # produces Main.class (bytecode)
javap -c Main            # disassemble it to see the bytecode instructions
java Main interviewer    # the JVM loads, verifies, interprets or JIT-compiles, and runs it
```

### Pitfalls

- Saying Java is "interpreted" or "compiled". It is both: compiled to bytecode ahead of time, then interpreted and JIT-compiled at run time.
- Benchmarking a cold JVM. Use JMH or warm the code up first, or the numbers mostly measure the interpreter.
