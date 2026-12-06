---
id: spring-boot-what-boot-adds
title: Your team runs a plain Spring Framework app as a WAR on a shared Tomcat. What would moving to Spring Boot actually change, and what would stay the same?
alsoAsked: What does Spring Boot add on top of the Spring Framework?
followUps:
  - q: Can a Spring Boot app still be deployed as a WAR?
    a: >-
      Yes. Extend `SpringBootServletInitializer`, package as `war`, and stop the embedded server from being bundled. In
      Boot 4 you swap `spring-boot-starter-tomcat` for `spring-boot-starter-tomcat-runtime` for this, and the external
      container must support Servlet 6.1. Most teams only do it when the platform forces them to, because you lose the
      "one artifact, one process" model.
  - q: How do you override a library version that the Boot BOM manages?
    a: >-
      With Maven and the starter parent, set the version property, such as `<flyway.version>`. With Gradle and the
      dependency-management plugin, set the same property in `gradle.properties` or the build script. Only do it for a
      security fix or a feature you need, and check that the version works with your Boot line, because the BOM
      versions were tested together.
  - q: How locked in are you once you adopt Spring Boot?
    a: >-
      Not very. Your beans are plain Spring beans, and Boot's API in application code is usually limited to
      `@SpringBootApplication`, `@ConfigurationProperties` and test annotations. The coupling sits in the build and the
      configuration property names, which is why major upgrades are mostly dependency and property changes.
difficulty: easy
tags: [spring, tooling]
order: 1
answer: >-
  Spring Boot doesn't replace Spring: the container, MVC, transactions and Spring Data are the same Framework code, and
  controllers and services are written exactly as before. Boot adds packaging and defaults on top. Starters are curated
  dependency sets, and the Boot BOM pins tested versions of hundreds of libraries, so you stop hand-picking Jackson,
  Hibernate and Tomcat versions. Auto-configuration creates the beans those jars need, such as a `DataSource`, a
  `DispatcherServlet` and a JSON mapper, and backs off when you define your own. The web server is embedded, so the build
  produces one executable jar that runs with `java -jar` instead of a WAR deployed to a shared server. It also brings
  externalised configuration, Actuator health and metrics, and test slices. The win is that each service owns its
  runtime and its versions, and the old shared-server coordination goes away.
---

### Definition

| Boot feature | What it replaces |
| --- | --- |
| Starters (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, …) | Hand-assembled dependency lists |
| Dependency management (the `spring-boot-dependencies` BOM) | Choosing and testing versions of Jackson, Hibernate, Netty, … yourself |
| Auto-configuration | Java or XML config for the `DataSource`, `EntityManagerFactory`, `DispatcherServlet`, JSON mapper |
| Embedded Tomcat or Jetty | Installing and patching an external servlet container |
| Executable (uber) jar | WAR files and app-server deployment |
| Externalised configuration | Home-made property loading per environment |
| Actuator | Home-grown health and metrics endpoints |
| Test slices, Testcontainers support | Hand-built test contexts |

In Boot 4 the auto-configuration is split into focused modules, each with its own starter, and `spring-boot-starter-web` was renamed `spring-boot-starter-webmvc`. The old name still resolves but is deprecated.

### Example

```kotlin title="build.gradle.kts"
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(25) }
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    runtimeOnly("org.postgresql:postgresql")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
}
```

None of the dependencies has a version: the BOM supplies them.

```java title="ShopApplication.java"
@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}
```

```bash title="Build and run"
./gradlew bootJar
java -jar build/libs/shop-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
```

### Real-life scenario

A company ran 14 services as WARs on one shared Tomcat cluster, with common libraries in the server's `lib/` folder. When one team needed a newer Jackson, every team had to test against it first, so upgrades took a quarter. After the move to Boot, each service shipped its own embedded Tomcat and its own BOM-managed versions in a container image, and teams upgraded on their own schedule. The code changes were small: delete `web.xml` and the XML config, add `@SpringBootApplication`, and move settings into `application.yml`.

### Pitfalls

- Pinning library versions by hand "just in case". You lose the tested combination, and the next Boot upgrade fights your overrides.
- Expecting Boot to make the code faster. It's the same Spring at run time; startup time and memory depend on what's on the classpath.
- Adding starters you don't use. Each one can trigger auto-configuration that needs settings, as when a JPA starter demands a datasource URL.
- Treating auto-configuration as magic. `--debug` prints the condition evaluation report, and `/actuator/conditions` shows it at run time.
