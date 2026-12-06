---
id: spring-boot-packaging-deployment
title: Every deploy pushes a 300 MB image layer, and in-flight requests fail with 502s during rollouts. How do you package a Boot service for containers and shut it down cleanly on Kubernetes?
alsoAsked: How do layered jars, buildpacks and graceful shutdown work in Spring Boot?
followUps:
  - q: Layered Dockerfile or Cloud Native Buildpacks?
    a: >-
      Buildpacks (`bootBuildImage` or `spring-boot:build-image`) need no Dockerfile, layer the app the same way every
      time, pick and patch the JRE, and set memory flags from the container limit. The default run image has no shell, so
      you debug with ephemeral containers. A Dockerfile gives full control for custom CA certificates or agents, but
      you own base-image patching. Either is fine as long as dependencies and application code end up in separate
      layers.
  - q: Why does Kubernetes OOM-kill a JVM whose `-Xmx` equals the container memory limit?
    a: >-
      The heap is only part of the process. Metaspace, thread stacks, the code cache, direct buffers and GC structures
      all live outside it, so the process grows past the cgroup limit and the kernel kills it with exit code 137, with no
      `OutOfMemoryError` and no heap dump. Size the heap as a percentage, such as `-XX:MaxRAMPercentage=75`, leave
      headroom, and use native memory tracking if the gap is still unclear.
  - q: What happens inside Boot when the pod receives `SIGTERM`?
    a: >-
      The JVM shutdown hook closes the application context. Readiness switches to `REFUSING_TRAFFIC`, and the web
      server's graceful shutdown runs in the first lifecycle phase: it stops accepting new requests and waits up to
      `spring.lifecycle.timeout-per-shutdown-phase` for in-flight ones. Then the other lifecycle beans, such as Kafka
      listener containers and schedulers, stop, beans are destroyed and pools close. If Kubernetes' grace period runs
      out first, the process gets `SIGKILL`.
difficulty: medium
tags: [spring, release, tooling]
order: 16
answer: >-
  An uber jar copied into one image layer changes completely on every build, so every deploy pushes all of it. Boot jars carry a layer index, and `java -Djarmode=tools -jar app.jar extract --layers`
  splits the jar into `dependencies`, `spring-boot-loader`, `snapshot-dependencies` and `application`. Copying those as
  separate layers means a code-only change pushes a few hundred kilobytes; buildpacks (`bootBuildImage`) do the same
  layering without a Dockerfile and also set JVM memory flags. For rollouts, graceful shutdown has been on by default since Boot 3.4: on `SIGTERM` the server stops taking
  new requests and gives in-flight ones up to `spring.lifecycle.timeout-per-shutdown-phase`, 30 seconds by default.
  Kubernetes removes the pod from the load balancer at the same time, not first, so I add a short `preStop` sleep and
  keep `terminationGracePeriodSeconds` above the sleep plus the shutdown timeout. In the container I size the heap with
  `-XX:MaxRAMPercentage` instead of a fixed `-Xmx`.
---

### Definition

| Layer (in order) | Contents | Changes |
| --- | --- | --- |
| `dependencies` | Released third-party jars | When you upgrade a library |
| `spring-boot-loader` | Boot's launcher classes | When you upgrade Boot |
| `snapshot-dependencies` | `-SNAPSHOT` jars | Often |
| `application` | Your classes and resources | Every build |

| Boot 4 packaging change | Effect |
| --- | --- |
| Embedded launch scripts removed | No more "fully executable" jars; run with `java -jar` or use a service manager |
| Classic loader removed | Delete any `loaderImplementation = CLASSIC` setting |
| `layertools` jar mode removed in 4.1 | Use `-Djarmode=tools` (`extract`, `list-layers`, and `sbom` in 4.2) |
| 4.2 default buildpacks builder | `paketobuildpacks/ubuntu-resolute-builder` (Ubuntu 26.04) |

### Example

```dockerfile title="Dockerfile"
FROM bellsoft/liberica-openjre-debian:25-cds AS builder
WORKDIR /builder
ARG JAR_FILE=build/libs/*.jar
COPY ${JAR_FILE} application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM bellsoft/liberica-openjre-debian:25-cds
WORKDIR /application
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
USER 1000
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
ENTRYPOINT ["java", "-jar", "application.jar"]
```

`application.jar` here is the thin jar produced by `extract`, which points at the extracted libraries. The exec-form `ENTRYPOINT` makes the JVM PID 1, so it receives `SIGTERM` directly.

```kotlin title="build.gradle.kts (buildpacks alternative)"
tasks.named<org.springframework.boot.gradle.tasks.bundling.BootBuildImage>("bootBuildImage") {
    imageName = "registry.example.com/shop/order-service:${project.version}"
    environment = mapOf("BP_JVM_VERSION" to "25")
}
```

```yaml title="application.yml"
spring:
  lifecycle:
    timeout-per-shutdown-phase: 25s
```

```yaml title="deployment.yaml (excerpt)"
spec:
  template:
    spec:
      terminationGracePeriodSeconds: 45
      containers:
        - name: order-service
          resources:
            requests: { cpu: "1", memory: 1Gi }
            limits: { memory: 1Gi }
          lifecycle:
            preStop:
              sleep:
                seconds: 10
```

The 10-second sleep plus the 25-second shutdown window stays inside the 45-second grace period. The built-in `sleep` action needs no shell, which matters with shell-less buildpack run images.

### Real-life scenario

A team saw a burst of 502s at the ingress on every rollout, although graceful shutdown was enabled. Kubernetes was sending `SIGTERM` and updating the endpoints at the same moment, and the ingress kept routing to the terminating pod for a few seconds after Tomcat had stopped accepting connections. A 10-second `preStop` sleep ended the 502s. In the same change they replaced `COPY app.jar` with the layered build: code-only deploys went from pushing 300 MB to under 1 MB, and node image pulls during scale-out got much faster.

### Pitfalls

- Using a shell-form `ENTRYPOINT java -jar app.jar`. The shell gets `SIGTERM`, the JVM may never see it, and graceful shutdown never runs.
- Setting `-Xmx` to the container limit. The pod is OOM-killed with exit code 137 and no heap dump.
- A `preStop` hook that runs `sh -c "sleep 10"` in an image with no shell. The hook fails; use the `sleep` action.
- Making the grace period shorter than the `preStop` sleep plus `timeout-per-shutdown-phase`. Kubernetes kills the pod mid-request.
- Upgrading to Boot 4.2 with the Paketo Spring Boot buildpack and Spring Cloud Bindings. Startup fails until you set `BP_SPRING_CLOUD_BINDINGS_DISABLED=true` at build time.
