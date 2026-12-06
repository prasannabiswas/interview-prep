---
id: spring-jwt-resource-server
title: A mobile app sends JWTs issued by Keycloak. Configure a stateless resource server so `GET /api/orders/{id}` returns only the caller's own orders, while admins can see any order.
alsoAsked: How do you secure a Spring REST API with JWTs and @PreAuthorize?
followUps:
  - q: Why are JWT APIs usually stateless with CSRF protection disabled?
    a: >-
      CSRF works because browsers attach cookies automatically to cross-site requests. A bearer token in the
      `Authorization` header is only sent when your code adds it, so a forged cross-site request has no credentials.
      Every request is authenticated from its token, so there is no session to store or share between instances. If you
      put the JWT in a cookie instead, CSRF applies again and protection must stay on.
  - q: How do you revoke a JWT before it expires?
    a: >-
      With purely local validation you can't, because the API never asks the issuer. Keep access tokens short-lived,
      such as 5 to 15 minutes, and revoke the refresh token at the identity provider. If you need instant revocation,
      use opaque tokens with introspection (`oauth2ResourceServer(o -> o.opaqueToken(...))`) or check a denylist of
      `jti` values in a custom validator, both of which cost a lookup per request.
  - q: Should a user asking for someone else's order get 403 or 404?
    a: >-
      Usually 404, so the API doesn't confirm which IDs exist. Do it by scoping the query to the caller, for example
      `findByIdAndCustomerId(id, userId)`, so "not yours" and "doesn't exist" look identical. Keep 403 for the cases where
      a role is missing, such as a customer calling an admin endpoint.
difficulty: hard
tags: [spring, security, auth, senior]
order: 19
answer: >-
  I add the OAuth2 resource server starter and set `spring.security.oauth2.resourceserver.jwt.issuer-uri`. Boot then
  builds a `JwtDecoder` that discovers the issuer's signing keys on the first request and checks the signature, `exp`
  and `nbf` with 60 seconds of clock skew, and `iss`; it checks `aud` only if I configure `audiences`, which I always do.
  In the `SecurityFilterChain` I enable `oauth2ResourceServer(o -> o.jwt(...))`, make sessions `STATELESS`, and disable
  CSRF because no cookies are involved. By default authorities come from the `scope` or `scp` claim with a `SCOPE_`
  prefix, but Keycloak puts roles in `realm_access.roles`, so I register a `JwtAuthenticationConverter` that maps them
  to `ROLE_` authorities, and `authentication.name` is the token's `sub`. URL rules handle coarse access, and the
  ownership rule goes into method security: with `@EnableMethodSecurity`, a `@PreAuthorize` or `@PostAuthorize`
  expression allows admins or the owner, and a denial throws `AccessDeniedException`, which becomes a 403. Because
  method security is proxy-based, the check only applies to calls that come through the bean.
---

### Definition

| Piece | Default | Change it with |
| --- | --- | --- |
| Signing keys | Discovered from `issuer-uri` metadata on the first request | `jwk-set-uri` to skip discovery |
| Claims validated | Signature, `exp`, `nbf` (60 s skew), `iss` | `audiences` property, `JwtTimestampValidator`, `JwtClaimValidator` |
| Authorities | `scope`/`scp` claim values with `SCOPE_` prefix | `JwtAuthenticationConverter` with a custom authorities converter |
| Principal name | `sub` claim | `JwtAuthenticationConverter.setPrincipalClaimName` |
| Method security | Off, even with Spring Boot | `@EnableMethodSecurity` |

| Annotation | Checked | Typical use |
| --- | --- | --- |
| `@PreAuthorize` | Before the call, with access to arguments (`#orderId`) | Roles, ownership via a bean (`@orderAccess.canRead(...)`) |
| `@PostAuthorize` | After the call, with `returnObject` | Ownership when the owner is on the returned object |
| `@PreFilter` / `@PostFilter` | Filters collections in or out | Small lists only; filtering in SQL is cheaper |
| `@AuthorizeReturnObject` | Proxies the returned object so its own annotations apply | Field-level rules on domain objects |

### Example

```yaml title="application.yml"
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://sso.example.com/realms/shop
          audiences: orders-api
```

```java title="SecurityConfig.java"
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(jwt -> jwt.jwtAuthenticationConverter(keycloakRoles())))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(csrf -> csrf.disable());
        return http.build();
    }

    private JwtAuthenticationConverter keycloakRoles() {
        var converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
            if (realmAccess == null || !(realmAccess.get("roles") instanceof Collection<?> roles)) {
                return List.of();
            }
            return roles.stream()
                    .map(role -> (GrantedAuthority) new SimpleGrantedAuthority("ROLE_" + role))
                    .toList();
        });
        return converter;
    }
}
```

```java title="OrderQueries.java"
@Service
public class OrderQueries {
    private final OrderRepository orders;

    public OrderQueries(OrderRepository orders) {
        this.orders = orders;
    }

    @PostAuthorize("hasRole('ADMIN') or returnObject.customerId() == authentication.name")
    public OrderView get(long orderId) {
        return orders.findById(orderId).map(OrderView::from).orElseThrow(OrderNotFoundException::new);
    }
}
```

A customer asking for another customer's order gets a 403 from the `@PostAuthorize` check. If the API should answer 404 instead, query with `findByIdAndCustomerId` for non-admins and drop the annotation.

### Real-life scenario

A security review found that the orders API accepted tokens that the same Keycloak realm issued to an internal analytics tool, because the resource server validated the issuer and signature but not the audience. Anyone with access to the analytics tool could call the orders API with their token. Adding `audiences: orders-api`, and configuring Keycloak to put that audience only into tokens for the mobile client, closed the gap.

### Pitfalls

- Forgetting `@EnableMethodSecurity`. Spring Boot does not enable it, so `@PreAuthorize` annotations are silently ignored.
- Writing `hasRole('ADMIN')` while the default converter only produces `SCOPE_...` authorities, so the rule never matches.
- Not validating `aud`, so any token from the same issuer is accepted.
- Calling a `@PreAuthorize` method from the same class. Like every proxy-based feature, the check is skipped.
- Long-lived access tokens, which cannot be revoked once issued.
