---
id: java-spring-rest-validation-errors
title: Design a `POST /api/orders` endpoint in Spring Boot that validates its input and returns consistent error responses.
followUps:
  - q: What is the difference between `@Controller` and `@RestController`?
    a: >-
      `@RestController` is `@Controller` plus `@ResponseBody`, so every handler's return value is written to the
      response body, as JSON through Jackson. A plain `@Controller` returns view names for server-side templates like
      Thymeleaf unless individual methods add `@ResponseBody`.
  - q: How do you validate nested objects and list elements in a request body?
    a: >-
      Put `@Valid` on the nested field, or on the type argument as in `List<@Valid Line> lines`, so validation cascades
      into each element. Without it only the constraints on the outer object are checked.
  - q: When do you use `@Validated` instead of `@Valid`?
    a: >-
      `@Valid` is the standard Jakarta annotation for cascading validation of a parameter or field. Spring's
      `@Validated` also supports validation groups, such as different rules for create and update, and on a class it
      turns on method-level validation, so constraints on service method parameters like `@NotNull` or `@Min(1)` are
      enforced.
difficulty: medium
tags: [spring, networking]
order: 15
answer: >-
  I accept a request DTO, a record with Jakarta Bean Validation constraints like `@NotBlank`, `@NotEmpty` and
  `@Positive`, and mark the parameter `@Valid @RequestBody` in a `@RestController`; that needs
  `spring-boot-starter-validation`. On success I return `201 Created` with a `Location` header and a response DTO,
  never the JPA entity. Invalid input throws `MethodArgumentNotValidException`, and a `@RestControllerAdvice` with
  `@ExceptionHandler` methods turns it and my domain exceptions into one error format. I use Spring 6's
  `ProblemDetail` (RFC 9457) with field-level messages and the right status: 400 for validation, 404 for not found and
  409 for conflicts.
---

### Example

```java title="CreateOrderRequest.java"
public record CreateOrderRequest(
        @NotBlank String customerId,
        @NotEmpty List<@Valid Line> lines) {

    public record Line(@NotBlank String sku, @Positive int quantity) {}
}
```

```java title="OrderController.java"
@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest request) {
        OrderResponse created = orderService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable long id) {
        return orderService.get(id);
    }
}
```

```java title="ApiExceptionHandler.java"
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail invalid(MethodArgumentNotValidException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Request validation failed");
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(error -> errors.put(error.getField(), error.getDefaultMessage()));
        problem.setProperty("errors", errors);
        return problem;
    }

    @ExceptionHandler(OrderNotFoundException.class)
    public ProblemDetail notFound(OrderNotFoundException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }
}
```

```json title="400 response (application/problem+json)"
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Request validation failed",
  "errors": {
    "customerId": "must not be blank",
    "lines[0].quantity": "must be greater than 0"
  }
}
```

| Situation | Status |
| --- | --- |
| Created | `201` with a `Location` header |
| Malformed JSON or failed validation | `400` |
| Resource not found | `404` |
| Business conflict, such as a duplicate or an invalid state change | `409` |
| Unexpected error | `500` with a generic message; details only in the logs |

Before Spring 7.1, Spring filled in `instance` with the request path when the handler left it empty. From 7.1 it leaves `instance` unset, because RFC 9457 means it to identify this specific occurrence of the problem; set it yourself, for example to an error id you can look up in the logs.

Setting `spring.mvc.problemdetails.enabled=true` makes Spring's own MVC exceptions, such as an unsupported media type, use the same `ProblemDetail` format.

### Real-life scenario

A mobile app team complained that every endpoint failed differently: some returned a plain string, some a stack trace, some `{ "error": ... }`. One `@RestControllerAdvice` returning `ProblemDetail` gave the app a single error parser, and validation errors came back keyed by field so the app could highlight the right input.

### Pitfalls

- Forgetting `spring-boot-starter-validation`. Without a validator on the classpath, `@Valid` silently does nothing.
- Returning JPA entities. You leak internal fields, risk lazy-loading errors during serialisation, and tie the API to the schema.
- Leaking exception messages or stack traces from unexpected errors to clients.
