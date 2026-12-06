---
id: spring-mvc-request-flow
title: Walk me through what Spring MVC does with `GET /api/orders/42`, from the servlet container to the JSON response. Where would you put authentication, request logging and error mapping?
alsoAsked: Explain the DispatcherServlet flow, and the difference between filters, interceptors and @ControllerAdvice.
followUps:
  - q: Why doesn't your `@RestControllerAdvice` catch an exception thrown in a servlet filter?
    a: >-
      Filters run outside the `DispatcherServlet`, and `@ExceptionHandler` methods are invoked by the dispatcher's
      `HandlerExceptionResolver`s, so a filter exception never reaches them. The container forwards it to its error
      handling instead, which in Boot is the `/error` endpoint with a different response shape. Have the filter write
      the error response itself; Spring Security does the same with its `AuthenticationEntryPoint` and
      `AccessDeniedHandler`.
  - q: You add a header in an interceptor's `postHandle`, but it never appears on `@RestController` responses. Why?
    a: >-
      For `@ResponseBody` and `ResponseEntity` methods, the `HandlerAdapter` writes and commits the response before
      `postHandle` runs, so headers added there are too late. Add the header in `preHandle`, in a filter, or in a
      `ResponseBodyAdvice`, which runs just before the message converter writes the body.
  - q: How would you inject the current tenant as a controller parameter, like `@CurrentTenant Tenant tenant`?
    a: >-
      Write a `HandlerMethodArgumentResolver` whose `supportsParameter` checks for the annotation and whose
      `resolveArgument` builds the `Tenant`, for example from a header or the authenticated principal. Register it in
      `WebMvcConfigurer.addArgumentResolvers`. That is the same mechanism Spring uses for `@PathVariable` and
      `@RequestBody`.
difficulty: medium
tags: [spring, networking, architecture]
order: 14
answer: >-
  The servlet container first runs the request through the servlet filter chain, which includes Spring Security, CORS
  and any logging filters, and then hands it to the `DispatcherServlet`. The dispatcher asks its `HandlerMapping`s for
  a handler: `RequestMappingHandlerMapping` matches the path, HTTP method, `consumes`/`produces`, and in Spring 7 the
  API version, and returns the controller method together with its `HandlerInterceptor`s. Interceptors' `preHandle`
  runs, then the `RequestMappingHandlerAdapter` invokes the method: argument resolvers build each parameter, so
  `@PathVariable` is converted to a `long` and `@RequestBody` is read by an `HttpMessageConverter`, such as Jackson, and
  validated. The return value goes through return-value handlers, and for `@ResponseBody` a message converter chosen by
  content negotiation writes the JSON. Then `postHandle` and `afterCompletion` run. If anything throws, the
  `HandlerExceptionResolver`s take over, which is where `@ExceptionHandler` and `@ControllerAdvice` methods are called.
  So authentication goes in a filter, which is what Spring Security is, request logging and correlation IDs go in a
  filter so they see every request, handler-specific checks go in an interceptor, and error mapping goes in a
  `@RestControllerAdvice`.
---

### The flow

| Step | Component | Job |
| --- | --- | --- |
| 1 | Servlet filters | Security, CORS, correlation IDs, logging; can wrap or reject the request |
| 2 | `DispatcherServlet` | Front controller for everything below |
| 3 | `HandlerMapping` | Finds the controller method and its interceptors |
| 4 | `HandlerInterceptor.preHandle` | Handler-aware checks; returning `false` stops the request |
| 5 | `HandlerAdapter` + `HandlerMethodArgumentResolver`s | Builds the arguments, with type conversion, message converters and validation |
| 6 | Controller method | Your code |
| 7 | `HandlerMethodReturnValueHandler` + `HttpMessageConverter` | Writes the return value, picking JSON or another format from the `Accept` header |
| 8 | `postHandle`, then `afterCompletion` | `afterCompletion` always runs, even after an exception |
| On error | `HandlerExceptionResolver`s | `@ExceptionHandler` / `@ControllerAdvice`, then `@ResponseStatus`, then Spring's defaults |

| | Filter | `HandlerInterceptor` | `@ControllerAdvice` |
| --- | --- | --- | --- |
| Belongs to | The Servlet API | Spring MVC | Spring MVC |
| Runs | Around the whole `DispatcherServlet` | Around the matched handler | When a handler throws, plus `@InitBinder` and `@ModelAttribute` |
| Knows which controller method runs | No | Yes, as a `HandlerMethod` | Yes |
| Sees requests rejected before MVC, such as by Spring Security | Yes | No | No |
| Can wrap the request or response | Yes | No | No |
| Typical use | Security, CORS, correlation IDs, compression | Timing per handler, annotation-driven checks | Mapping exceptions to `ProblemDetail` |

### Example

```java title="CorrelationIdFilter.java"
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class CorrelationIdFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String id = Optional.ofNullable(request.getHeader("X-Correlation-Id"))
                .orElseGet(() -> UUID.randomUUID().toString());
        MDC.put("correlationId", id);
        response.setHeader("X-Correlation-Id", id);
        try {
            chain.doFilter(request, response);
        } finally {
            MDC.remove("correlationId");
        }
    }
}
```

```java title="SlowHandlerInterceptor.java"
class SlowHandlerInterceptor implements HandlerInterceptor {
    private static final Logger log = LoggerFactory.getLogger(SlowHandlerInterceptor.class);

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        request.setAttribute("startNanos", System.nanoTime());
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler,
            Exception ex) {
        long millis = (System.nanoTime() - (long) request.getAttribute("startNanos")) / 1_000_000;
        if (millis > 1_000 && handler instanceof HandlerMethod method) {
            log.warn("{} took {} ms", method, millis);
        }
    }
}
```

```java title="WebConfig.java"
@Configuration
class WebConfig implements WebMvcConfigurer {

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new SlowHandlerInterceptor()).addPathPatterns("/api/**");
    }
}
```

The filter tags every request, including ones Spring Security rejects. The interceptor can name the controller method, which a filter cannot.

### Real-life scenario

A rate-limiting filter threw a `TooManyRequestsException` and the team expected their `@RestControllerAdvice` to turn it into a 429 `ProblemDetail`. Clients got a 500 in Boot's default error format instead, because the exception was thrown before the `DispatcherServlet` and went to the container's `/error` handling. The filter was changed to write the 429 response itself, using the same `ProblemDetail` shape as the advice.

### Pitfalls

- Reading the request body in a filter. The stream can only be read once, so the controller gets an empty body; wrap it with `ContentCachingRequestWrapper` and read the cached bytes after the chain runs.
- Setting headers in `postHandle` for `@ResponseBody` methods. The response is already committed.
- Expecting `@ControllerAdvice` to handle exceptions from filters.
- A custom filter that needs the authenticated user but is ordered before Spring Security's filter, so the security context is still empty.
