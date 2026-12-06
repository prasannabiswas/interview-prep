---
id: spring-boot-actuator-health-probes
title: Every time the database has a 30-second blip, all your pods restart at once. Which probe is wrong, and how should Actuator health and endpoint exposure be set up on Kubernetes?
alsoAsked: What is the difference between liveness and readiness probes in Spring Boot Actuator, and how do you secure Actuator endpoints?
followUps:
  - q: Why expose the probes on the main server port when Actuator runs on a separate management port?
    a: >-
      A probe on the management port can succeed while the main connector is broken or its threads are exhausted, so
      Kubernetes keeps routing traffic to a pod that can't serve it. Setting
      `management.endpoint.health.probes.add-additional-paths=true` also serves the liveness and readiness groups at
      `/livez` and `/readyz` on the main port, while metrics and the other endpoints stay on the private management
      port.
  - q: How do you take a pod out of rotation from code, for example during a long cache rebuild?
    a: >-
      Publish `AvailabilityChangeEvent.publish(publisher, this, ReadinessState.REFUSING_TRAFFIC)` and publish
      `ACCEPTING_TRAFFIC` when you're done; the readiness group reflects it, so Kubernetes stops routing to the pod
      without restarting it. Publishing `LivenessState.BROKEN` asks for a restart, so keep that for a state the app
      truly can't recover from, such as a corrupted local cache.
  - q: What should a custom `HealthIndicator` avoid?
    a: >-
      Slow or unbounded checks. Probes call health every few seconds on every pod, so a check that makes a remote call
      needs a short timeout, and an expensive one should cache its last result. Don't add it to the liveness group, and
      think twice before adding a dependency shared by all pods to readiness. In Boot 4 the health API lives in the
      `org.springframework.boot.health` packages, for example `org.springframework.boot.health.contributor.HealthIndicator`.
difficulty: medium
tags: [spring, monitoring]
order: 13
answer: >-
  The liveness probe is checking something it shouldn't. Kubernetes restarts a container whose liveness probe fails and
  stops routing traffic to one whose readiness probe fails. If liveness points at `/actuator/health`, which includes the
  `db` indicator, a database blip fails every pod's liveness at once and Kubernetes restarts them all, which fixes
  nothing and adds a reconnect storm. Liveness should only answer "is this JVM broken beyond repair?", so it calls
  `/actuator/health/liveness`, which by default contains only `livenessState`. Readiness calls
  `/actuator/health/readiness`, and adding a shared dependency such as the database to it is a judgement call: if the
  database is down for everyone, removing every pod just turns errors into ingress 503s. Boot 4 enables these probe
  groups by default; Boot 3 only did so on Kubernetes. Only `health` is exposed over HTTP by default. I expose `health`,
  `info` and `prometheus` on a management port that isn't routed publicly, and protect anything else with Spring
  Security and `EndpointRequest`.
---

### Definition

| Probe | Kubernetes action on failure | Actuator group | Should include |
| --- | --- | --- | --- |
| Startup | Keeps restarting until it passes, then hands over to liveness | Usually the liveness path | Nothing extra; give it a long `failureThreshold` |
| Liveness | Restart the container | `/actuator/health/liveness` (`livenessState`) | Only state the app can't recover from |
| Readiness | Remove the pod from the Service endpoints | `/actuator/health/readiness` (`readinessState`) | Dependencies owned by this pod; shared ones only after thought |

| Setting | Default |
| --- | --- |
| HTTP-exposed endpoints | `health` only |
| `management.endpoint.health.show-details` | `never` |
| `management.endpoint.health.probes.enabled` | `true` in Boot 4 (Boot 3: only when running on Kubernetes) |
| Endpoint access | Unrestricted for all but `shutdown` and `heapdump`; set with `management.endpoint.<id>.access` |

### Example

```yaml title="application.yml"
server:
  port: 8080
management:
  server:
    port: 8081
  endpoints:
    web:
      exposure:
        include: "health,info,prometheus"
  endpoint:
    health:
      show-details: when-authorized
      probes:
        add-additional-paths: true
      group:
        readiness:
          include: "readinessState,redis"
```

```yaml title="deployment.yaml (excerpt)"
startupProbe:
  httpGet: { path: /livez, port: 8080 }
  periodSeconds: 5
  failureThreshold: 36
livenessProbe:
  httpGet: { path: /livez, port: 8080 }
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:
  httpGet: { path: /readyz, port: 8080 }
  periodSeconds: 5
```

Here Redis is a per-pod sidecar cache, so losing it really does make this pod unfit for traffic. The shared database stays out of both groups; the app returns errors through its own error handling and circuit breakers instead.

```java title="ActuatorSecurityConfig.java"
@Configuration
class ActuatorSecurityConfig {

    @Bean
    @Order(1)
    SecurityFilterChain actuator(HttpSecurity http) throws Exception {
        http.securityMatcher(EndpointRequest.toAnyEndpoint())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(EndpointRequest.to("health", "info")).permitAll()
                        .anyRequest().hasRole("OPS"))
                .httpBasic(Customizer.withDefaults());
        return http.build();
    }
}
```

### Real-life scenario

An order service pointed both Kubernetes probes at `/actuator/health`. During a 40-second database failover, the `db` indicator went `DOWN`, every pod failed liveness three times, and Kubernetes restarted all 30 pods together. They came back while the database was still settling, opened 30 full connection pools at once, and the outage stretched to six minutes. Switching to the liveness and readiness groups, with the database in neither, kept the pods running through the next failover: requests failed for 40 seconds and then recovered on their own.

### Pitfalls

- Pointing liveness at `/actuator/health`. Any `DOWN` indicator, even disk space or a downstream service, restarts the pod.
- Exposing `*` on the public port. `env`, `heapdump` and `configprops` leak secrets and memory contents.
- Putting the probes only on a separate management port. They can pass while the main server is unusable.
- Writing health checks that make slow remote calls on every probe. Use timeouts and cache the result.
- Forgetting a startup probe for slow-starting apps. Liveness kills the pod before it finishes starting.
