---
id: spring-security-architecture
title: A request to `/api/orders` gets a 401 before your controller is ever called. Explain how Spring Security sits in front of Spring MVC and how a request is authenticated and authorized.
alsoAsked: Explain the Spring Security filter chain architecture, and the difference between authentication and authorization.
followUps:
  - q: Why does Spring Security need `DelegatingFilterProxy` at all?
    a: >-
      The servlet container creates and calls filters itself and knows nothing about Spring beans. `DelegatingFilterProxy`
      is an ordinary servlet filter registered with the container that looks up a Spring bean, `FilterChainProxy`, and
      hands every request to it. That lets the security filters be normal Spring beans with dependency injection and
      lifecycle, and lets the application context start after the container has registered its filters.
  - q: The API should get 401 JSON responses but the web pages need a login form. How do you configure that?
    a: >-
      Declare two `SecurityFilterChain` beans. Give the API chain `securityMatcher("/api/**")`, a resource-server or
      basic-auth setup and `@Order(1)`; give the web chain form login and a later order. `FilterChainProxy` uses only the
      first chain whose matcher fits, so a chain without a `securityMatcher` matches everything and must come last.
  - q: How do you add a custom filter, and what goes wrong if it is also a `@Component`?
    a: >-
      Add it to a chain with `http.addFilterBefore(filter, BearerTokenAuthenticationFilter.class)` or `addFilterAfter`.
      If the class is also a `@Component`, Spring Boot registers every `Filter` bean with the servlet container as well,
      so it runs a second time outside the security chain, for every request. Either don't make it a bean, or register a
      `FilterRegistrationBean` for it with `setEnabled(false)`.
difficulty: medium
tags: [spring, security, auth, architecture]
order: 18
answer: >-
  Spring Security is a chain of servlet filters that runs before the `DispatcherServlet`. The container calls a
  `DelegatingFilterProxy`, which hands the request to the Spring bean `FilterChainProxy`, which picks the first
  `SecurityFilterChain` whose matcher fits the request and runs its filters in order. Authentication answers "who are
  you?": a filter such as `BearerTokenAuthenticationFilter` extracts credentials, an `AuthenticationManager` delegates
  them to the matching `AuthenticationProvider`, and on success the `Authentication` is stored in the
  `SecurityContextHolder`, which is thread-local. Authorization answers "may you do this?": the `AuthorizationFilter`,
  near the end of the chain, checks the `authorizeHttpRequests` rules, and method security adds finer checks later. A
  request without credentials stays anonymous, the `AuthorizationFilter` denies it, and the `ExceptionTranslationFilter`
  calls the `AuthenticationEntryPoint`, which returns the 401 your controller never saw; an authenticated user without
  the right authority gets a 403. Configuration is done with `SecurityFilterChain` beans and the lambda DSL, which in
  Spring Security 7 is the only DSL, since `and()` and `authorizeRequests` were removed.
---

### Definition

| Component | Role |
| --- | --- |
| `DelegatingFilterProxy` | Servlet filter registered with the container; delegates to a Spring bean |
| `FilterChainProxy` (bean `springSecurityFilterChain`) | Chooses the first matching `SecurityFilterChain`; also applies the HTTP firewall |
| `SecurityFilterChain` | An ordered list of security filters for the requests it matches |
| `SecurityContextHolder` | Holds the current `Authentication`; thread-local by default |
| `AuthenticationManager` (`ProviderManager`) | Passes credentials to the `AuthenticationProvider` that supports them |
| `AuthenticationProvider` | Verifies one kind of credential: password, JWT, one-time token, … |
| `ExceptionTranslationFilter` | `AuthenticationException` → `AuthenticationEntryPoint` (401); `AccessDeniedException` → `AccessDeniedHandler` (403) |
| `AuthorizationFilter` | Applies the `authorizeHttpRequests` rules through an `AuthorizationManager` |

| | Authentication | Authorization |
| --- | --- | --- |
| Question | Who are you? | Are you allowed to do this? |
| Failure status | 401 Unauthorized | 403 Forbidden |
| Where | Authentication filters and the `AuthenticationManager` | `AuthorizationFilter`, then method security |

Notable Spring Security 7 changes: `and()` and `authorizeRequests` are gone, `AntPathRequestMatcher` and `MvcRequestMatcher` are replaced by `PathPatternRequestMatcher`, `AuthorizationManager#check` is replaced by `authorize`, multi-factor authentication support was added (`@EnableMultiFactorAuthentication`), and Spring Authorization Server became part of Spring Security.

### Example

```java title="SecurityConfig.java"
@Configuration
@EnableWebSecurity
class SecurityConfig {

    @Bean
    @Order(1)
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/api/**")
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(csrf -> csrf.disable());
        return http.build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain web(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/login", "/css/**").permitAll()
                .anyRequest().authenticated())
            .formLogin(Customizer.withDefaults());
        return http.build();
    }
}
```

```java title="Old style (does not compile on Spring Security 7)"
http.authorizeRequests()
        .antMatchers("/admin/**").hasRole("ADMIN")
        .and()
        .formLogin();
```

Rules inside `authorizeHttpRequests` are checked top to bottom and the first match wins, so specific rules go before `anyRequest()`.

### Real-life scenario

A team added an `/api/**` chain for their new mobile API but left the existing form-login chain, which had no `securityMatcher`, first in order. Every unauthenticated API call got a 302 redirect to `/login` with an HTML body instead of a 401, and the mobile app's token-refresh logic never triggered. Adding `securityMatcher("/api/**")` and `@Order(1)` to the API chain, so it was checked first, fixed it in one line.

### Pitfalls

- A catch-all chain ordered before more specific chains. It shadows them completely.
- Disabling CSRF on a browser app that uses session cookies. That is only safe for stateless token APIs.
- Mixing up `hasRole("ADMIN")`, which checks for the authority `ROLE_ADMIN`, with `hasAuthority("ADMIN")`.
- Expecting the security context in `@Async` code. It is thread-local unless you propagate it, for example with `DelegatingSecurityContextAsyncTaskExecutor`.
