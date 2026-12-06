---
id: spring-boot-aot-native-image
title: Your team wants a Boot service that scales to zero and starts in under 100 ms, and someone proposes GraalVM native images. What do you gain and lose, and when is the JVM with an AOT cache the better choice?
alsoAsked: Native image vs JVM with CDS or the AOT cache in Spring Boot, and what are reflection hints?
followUps:
  - q: How do you find and fix missing reflection hints?
    a: >-
      They fail only at run time, as a `ClassNotFoundException`, a missing resource, or JSON fields that silently don't
      bind. Run the test suite as a native image with `nativeTest` in CI, run the GraalVM tracing agent over JVM tests to
      record what is reflected, and rely on the GraalVM reachability metadata repository that the native build tools
      use automatically. For your own code, add a `RuntimeHintsRegistrar` with `@ImportRuntimeHints`, or
      `@RegisterReflectionForBinding` for types that are only serialised reflectively.
  - q: How is the JDK's AOT cache different from Spring AOT?
    a: >-
      The AOT cache is a JVM feature: a training run records classes already loaded and linked, and later runs map them
      in, while the JIT still compiles hot code. It puts no restrictions on the app, but the cache only works with the
      same JDK and the same extracted classpath. Spring AOT is a build step that turns bean definitions into generated
      Java code plus hints; native images require it, and on the JVM it's optional (`-Dspring.aot.enabled=true`) and
      brings the fixed-bean-graph restrictions. The two can be combined.
  - q: Native image or JVM for a busy, long-running API?
    a: >-
      Usually the JVM. The JIT reaches higher peak throughput using runtime profiles, you can choose G1 or ZGC, and JFR,
      agents and heap dumps all work. Startup matters less when readiness probes and rolling deploys hide it. Native
      wins for scale-to-zero, command-line tools, sidecars and dense deployments with tight memory. Measure both under
      realistic load, including p99 latency and memory, before deciding.
difficulty: hard
tags: [spring, performance, jvm]
order: 17
answer: >-
  A native image compiles the app ahead of time into a platform-specific executable under a closed-world assumption:
  GraalVM analyses what is reachable at build time and leaves everything else out. You get startup in tens of
  milliseconds and a much smaller memory footprint, which suits scale-to-zero, CLIs and many small pods. You pay with
  long, memory-hungry builds, peak throughput that is usually below a warmed-up JIT, thinner diagnostics, and
  restrictions. Spring AOT evaluates bean definitions and conditions at build time and generates code and hints, so the
  bean graph is fixed and `@Profile` or `@ConditionalOnProperty` decisions can't change at startup. Anything loaded
  reflectively that Spring can't see needs a `RuntimeHintsRegistrar` or `@RegisterReflectionForBinding`. The middle
  ground is the JVM with the JDK's AOT cache, which Boot supports on Java 25 and later: a
  training run records loaded and linked classes, startup drops noticeably (JEP 483 reports about 40% for Spring
  PetClinic), and nothing about the app is restricted. Boot 4 requires GraalVM 25 for native images.
---

### Definition

| | JVM (JIT) | JVM + AOT cache (Java 25+) | JVM + Spring AOT | GraalVM native image |
| --- | --- | --- | --- | --- |
| Startup | Seconds | Noticeably faster | Somewhat faster | Tens of milliseconds |
| Memory | Highest | Similar | Similar | Much lower |
| Peak throughput | Best after warm-up | Same as JIT | Same as JIT | Usually lower |
| Build cost | Fast | A training run while building the image | An extra AOT step | Minutes and several GB of RAM |
| Restrictions | None | Same JDK and extracted classpath as the training run | Fixed bean graph and profiles | Closed world, hints for reflection, fixed profiles |
| Diagnostics | Full | Full | Full | More limited |

CDS (`-XX:SharedArchiveFile`) is the predecessor of the AOT cache; Boot's docs recommend the AOT cache on Java 25 and later. Spring Data 2025.1 also generates repository query code during AOT processing.

### Example

```kotlin title="build.gradle.kts (native)"
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("org.graalvm.buildtools.native") version "1.1.20"
}
```

```bash title="Native build, test and image"
./gradlew nativeCompile
./build/native/nativeCompile/order-service
./gradlew nativeTest
./gradlew bootBuildImage
```

With the native plugin applied, `bootBuildImage` produces a container image with the native executable instead of a JVM.

```java title="NativeHints.java"
@Configuration
@ImportRuntimeHints(NativeHints.VendorPricing.class)
@RegisterReflectionForBinding({PriceQuote.class, PriceQuote.Line.class})
class NativeHints {

    static class VendorPricing implements RuntimeHintsRegistrar {

        @Override
        public void registerHints(RuntimeHints hints, ClassLoader classLoader) {
            hints.resources().registerPattern("pricing/rules/*.csv");
            hints.reflection().registerType(TypeReference.of("com.vendor.pricing.RuleEngine"),
                    MemberCategory.INVOKE_PUBLIC_CONSTRUCTORS, MemberCategory.INVOKE_PUBLIC_METHODS);
        }
    }
}
```

The JVM alternative, using the steps from Boot's AOT cache docs:

```bash title="JVM with an AOT cache (Java 25+)"
java -Djarmode=tools -jar build/libs/order-service.jar extract --destination app
cd app
java -XX:AOTCacheOutput=app.aot -Dspring.context.exit=onRefresh -jar order-service.jar
java -XX:AOTCache=app.aot -jar order-service.jar
```

`spring.context.exit=onRefresh` stops the training run once the context has started. In a Dockerfile the training run is a `RUN` step, and buildpacks do it when `BP_JVM_AOTCACHE_ENABLED=true`.

### Real-life scenario

A team moved a webhook receiver to a native image to run it on a scale-to-zero platform. The first deploy started in under a tenth of a second but returned quotes with empty line items: a vendor DTO was only ever deserialised reflectively, so GraalVM had removed its constructor metadata. `@RegisterReflectionForBinding` fixed it, and `nativeTest` joined the CI pipeline. Weeks later, a feature flag implemented with `@ConditionalOnProperty` did nothing when set in production, because the condition had been decided at build time; it became a runtime check in code. Their main order API stayed on the JVM, where an AOT cache built during the image build gave most of the startup gain without the closed-world restrictions.

### Pitfalls

- Expecting `@Profile` or `@ConditionalOnProperty` to change behaviour at startup of a native or Spring-AOT build. They were evaluated during the build.
- Testing only on the JVM. Reflection, resource and proxy problems in native images appear only when the native binary runs.
- Training the AOT cache on the uber jar, or on a different JDK. Boot's docs note the cache has no effect unless used with the extracted layout it was trained on.
- Choosing native for throughput. It's a startup and memory optimisation; a warmed-up JIT usually wins on peak throughput.
- Underestimating native build cost. CI agents need several GB of RAM and builds take minutes, so keep JVM builds for the fast feedback loop.
