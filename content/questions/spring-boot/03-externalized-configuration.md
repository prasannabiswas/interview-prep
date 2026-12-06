---
id: spring-boot-externalized-configuration
title: Production connects to the wrong database even though `application-prod.yml` has the right URL. How does Spring Boot decide which value wins, and how do you find the culprit?
alsoAsked: Explain Spring Boot property-source precedence, profiles and @ConfigurationProperties.
followUps:
  - q: Why bind settings to a `@ConfigurationProperties` record instead of using `@Value` everywhere?
    a: >-
      A record groups related settings under one prefix, is immutable, and gets IDE auto-completion from the
      configuration metadata processor. Relaxed binding maps `APP_PAYMENTS_TIMEOUT` or `app.payments.timeout` onto the
      same field, and `@Validated` with Bean Validation checks every value at startup. `@Value` strings are scattered
      through the code, a typo only shows up at run time, and nothing validates the value. `@Value` is still fine for a
      single one-off setting.
  - q: How are profile groups different from `spring.profiles.include`?
    a: >-
      A group gives a logical name to a set of profiles, for example `spring.profiles.group.prod=proddb,prodmq`, so
      activating `prod` also activates its members. `include` adds profiles on top of whatever is active. Both can only
      be declared in non-profile-specific documents. Groups keep the definition of "what prod means" in one place, and
      the deployment only sets `SPRING_PROFILES_ACTIVE=prod`.
  - q: How do you give a Boot app its secrets on Kubernetes without baking them into the image?
    a: >-
      Mount the Secret as a volume and import it with `spring.config.import=optional:configtree:/etc/secrets/`. Each
      file name becomes a property name and its content the value, so a file named `spring.datasource.password` binds
      directly. Environment variables also work, but they tend to leak into crash dumps, process listings and support
      bundles. For rotation and audit, use a secret store such as Vault through its Spring Cloud integration.
difficulty: medium
tags: [spring, security]
order: 3
answer: >-
  Boot builds one `Environment` from an ordered list of property sources, and a later source overrides an earlier one.
  From lowest to highest it is roughly: default properties, `@PropertySource`, config files, OS environment variables,
  Java system properties, `SPRING_APPLICATION_JSON`, then command-line arguments, with test properties above all of
  them. Among config files, the packaged `application.yml` loses to packaged profile files, which lose to files outside
  the jar. So a forgotten `SPRING_DATASOURCE_URL` on the pod beats the correct value in `application-prod.yml`. To find
  it, I check `/actuator/env/spring.datasource.url`: values are masked by default, but it lists every source that
  defines the key and which one won. I bind settings to `@ConfigurationProperties` records with `@Validated`, so a
  missing or malformed value fails startup instead of the first request. Secrets come from mounted files or a secret
  store through `spring.config.import`, never from the jar or git.
---

### Definition

Property sources, lowest to highest precedence:

| # | Source | Typical use |
| --- | --- | --- |
| 1 | `SpringApplication.setDefaultProperties` | Library defaults |
| 2 | `@PropertySource` on `@Configuration` | Legacy property files (added too late for `logging.*`) |
| 3 | Config data: `application.yml` and profile files | Defaults and per-environment settings |
| 4 | `random.*` | Random ports, test ids |
| 5 | OS environment variables | Container and platform settings |
| 6 | Java system properties (`-D…`) | JVM-level overrides |
| 7 | `SPRING_APPLICATION_JSON` | Many settings in one variable |
| 8 | Command-line arguments (`--server.port=9000`) | One-off overrides |
| 9 | Test properties (`@SpringBootTest(properties)`, `@DynamicPropertySource`, `@TestPropertySource`) | Tests only |

Config files, lowest to highest: `application.yml` in the jar, `application-{profile}.yml` in the jar, `application.yml` outside the jar, `application-{profile}.yml` outside the jar. If `.properties` and `.yml` sit in the same location, `.properties` wins.

| Feature | What it does |
| --- | --- |
| `spring.profiles.active` | Activates profiles, usually through `SPRING_PROFILES_ACTIVE` |
| `spring.profiles.group.<name>` | One profile name that switches on several |
| `spring.config.activate.on-profile` | Makes one document in a multi-document YAML file profile-specific |
| `spring.config.import` | Pulls in more config: files, `configtree:` directories, `env:` variables, `optional:` if it may be missing |

### Example

```java title="PaymentsProperties.java"
@Validated
@ConfigurationProperties(prefix = "app.payments")
public record PaymentsProperties(
        @NotNull URI gatewayUrl,
        @NotBlank String apiKey,
        @DefaultValue("5s") Duration timeout,
        @Min(1) @Max(10) @DefaultValue("3") int maxRetries) {
}
```

```java title="ShopApplication.java"
@SpringBootApplication
@ConfigurationPropertiesScan
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}
```

```yaml title="application.yml"
spring:
  config:
    import: "optional:configtree:/etc/secrets/"
  profiles:
    group:
      prod: "proddb,prodmq"
app:
  payments:
    gateway-url: "https://sandbox.pay.example.com"
---
spring:
  config:
    activate:
      on-profile: "prod"
app:
  payments:
    gateway-url: "https://pay.example.com"
    timeout: 3s
```

The API key comes from a mounted file at `/etc/secrets/app.payments.api-key`. If it is missing, startup fails with a binding report naming `app.payments.api-key`, instead of the first payment failing at run time. Validation needs `spring-boot-starter-validation` on the classpath.

```bash title="Which source won? (env endpoint exposed on the management port)"
curl -s localhost:8081/actuator/env/spring.datasource.url | jq '.property.source, [.propertySources[] | select(.property) | .name]'
```

### Real-life scenario

After a database migration, one region kept writing to the old primary. `application-prod.yml` had the new URL, and the team spent an hour diffing YAML. `/actuator/env/spring.datasource.url` showed the value came from `systemEnvironment`: an old Helm chart still set `SPRING_DATASOURCE_URL`, and environment variables outrank every config file. They removed the variable, moved connection settings into one ConfigMap mounted as a file, and added a startup log line printing the active profiles and the database host (not the password).

### Pitfalls

- Forgetting that environment variables beat `application-*.yml`. Old variables in Helm charts and CI pipelines are the usual culprits.
- Activating profiles inside profile-specific files. `spring.profiles.active`, `include` and `group` are only allowed in non-profile-specific documents.
- Using `@PropertySource` for `logging.*` or `spring.main.*`. Those are read before the context refreshes, so the values are ignored.
- Exposing `/actuator/env` with `show-values: always` on a public port. It hands out every secret in the environment.
- Putting secrets in `application-prod.yml` in git. Use mounted secrets, a vault, or at least environment variables injected by the platform.
