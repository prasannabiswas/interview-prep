---
id: java-spring-boot-auto-configuration
title: You add `spring-boot-starter-web` and suddenly have Tomcat, Jackson and a `DispatcherServlet`. What actually happened?
followUps:
  - q: How do you find out why an auto-configuration did or did not apply?
    a: >-
      Start the app with `--debug`, or set `debug=true`, to print the condition evaluation report. It lists every
      auto-configuration as a positive or negative match together with the condition that decided it. With Actuator,
      the `/actuator/conditions` endpoint shows the same report at run time.
  - q: How do you turn off a specific auto-configuration?
    a: >-
      Exclude it with `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)` or the
      `spring.autoconfigure.exclude` property. Often you do not need to: defining your own bean of that type makes the
      auto-configuration back off because of `@ConditionalOnMissingBean`.
  - q: How would you write your own starter for a shared library?
    a: >-
      Write an auto-configuration class annotated `@AutoConfiguration`, guard its beans with conditions such as
      `@ConditionalOnClass` and `@ConditionalOnMissingBean`, bind settings with `@ConfigurationProperties`, and list the
      class in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`. Ship it with a
      starter module that only pulls in the library and the auto-configuration.
difficulty: medium
tags: [spring]
order: 24
answer: >-
  A starter is a curated dependency bundle: `spring-boot-starter-web` pulls in Spring MVC, embedded Tomcat and Jackson
  at versions that work together. Auto-configuration is what turns those jars into beans. `@SpringBootApplication`
  includes `@EnableAutoConfiguration`, which loads the auto-configuration classes listed in each jar's
  `AutoConfiguration.imports` file. Each one is guarded by conditions such as `@ConditionalOnClass` (is Tomcat on the
  classpath?), `@ConditionalOnMissingBean` (has the app defined its own?) and `@ConditionalOnProperty`. So Boot creates
  sensible defaults, you tune them in `application.yml`, and it backs off as soon as you define your own bean.
---

### Definition

`@SpringBootApplication` is three annotations in one:

| Annotation | Does |
| --- | --- |
| `@SpringBootConfiguration` | Marks the class as a `@Configuration` source |
| `@ComponentScan` | Scans the class's package and sub-packages for `@Component`, `@Service`, `@Controller`, … |
| `@EnableAutoConfiguration` | Imports the auto-configurations listed by every jar on the classpath |

Your own beans are registered first and the auto-configurations are processed afterwards, which is why `@ConditionalOnMissingBean` can see whether you already defined a bean.

| Starter | Brings in |
| --- | --- |
| `spring-boot-starter-web` | Spring MVC, embedded Tomcat, Jackson |
| `spring-boot-starter-data-jpa` | Spring Data JPA, Hibernate, HikariCP |
| `spring-boot-starter-validation` | Hibernate Validator (Jakarta Bean Validation) |
| `spring-boot-starter-security` | Spring Security with a secure-by-default filter chain |
| `spring-boot-starter-actuator` | Health, metrics and info endpoints |
| `spring-boot-starter-test` | JUnit 5, Mockito, AssertJ, Spring Test |

### Example

A shared SMS library can configure itself the same way Boot's own modules do:

```java title="SmsAutoConfiguration.java"
@ConfigurationProperties(prefix = "sms")
record SmsProperties(String apiKey, String senderId) {}

@AutoConfiguration
@ConditionalOnClass(SmsClient.class)
@EnableConfigurationProperties(SmsProperties.class)
public class SmsAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnProperty(prefix = "sms", name = "enabled", havingValue = "true", matchIfMissing = true)
    SmsClient smsClient(SmsProperties properties) {
        return new SmsClient(properties.apiKey(), properties.senderId());
    }
}
```

```text title="META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports"
com.acme.sms.SmsAutoConfiguration
```

Any service that adds the jar gets an `SmsClient` bean configured from `sms.api-key` and `sms.sender-id`, unless it defines its own.

### Real-life scenario

A team added `spring-boot-starter-data-jpa` for one experimental entity, and the app stopped starting with "Failed to configure a DataSource: 'url' attribute is not specified". The JPA starter brought Spring JDBC and HikariCP onto the classpath, so `DataSourceAutoConfiguration` activated and needed a URL. The fix was either to configure `spring.datasource.url` or to drop the starter until it was needed.

### Pitfalls

- Using `META-INF/spring.factories` to register auto-configurations. Spring Boot 3 only reads the `AutoConfiguration.imports` file for that.
- Fighting auto-configuration with exclusions everywhere, when defining one bean or setting one property would make it back off.
- Letting `@ComponentScan` pick up an auto-configuration class by putting it in a scanned package. Auto-configurations should only be loaded through the imports file.
