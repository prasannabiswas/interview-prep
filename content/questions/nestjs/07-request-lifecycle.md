---
id: nestjs-request-lifecycle
title: Walk me through every layer a request passes through in NestJS, in order, including what happens when something throws.
followUps:
  - q: Which exception filters can catch an error thrown in middleware?
    a: >-
      Only global ones. Middleware runs before Nest has selected a route handler, so route- and controller-scoped
      filters don't apply yet.
  - q: Why does an interceptor that logs `request.body` show fields that validation should have stripped?
    a: >-
      Interceptors' before-logic runs before pipes, so nothing has been validated yet. Also, `ValidationPipe` returns a
      new value to the handler instead of mutating `request.body`, so log the DTO the handler receives if you want the
      cleaned data.
  - q: Do global guards run before or after controller-level guards?
    a: >-
      Before. Guards run global, then controller, then route, and guards inside one `@UseGuards()` run in the order
      listed. That is why a global `RolesGuard` can run before a controller-level auth guard has set `request.user`.
difficulty: medium
tags: [architecture, networking]
order: 7
answer: >-
  Middleware runs first (global, then module-bound), then guards (global, controller, route), then the "before" part
  of interceptors (global, controller, route), then pipes (global, controller, route, then parameter pipes), then the
  handler and the services it calls. On the way out, interceptors run their "after" logic in reverse order (route,
  controller, global) and the response is sent. If anything throws, exception filters turn it into a response: route
  filters are checked first, then controller, then global, and only one filter handles a given exception. This order
  explains real bugs, such as an interceptor seeing the raw body before pipes have run, or a roles guard running
  before the user is attached.
---

### The order

| Step | Layer | Order within the layer | Typical job |
| --- | --- | --- | --- |
| 1 | Middleware | Global (`app.use`), then module-bound (`configure()`) | Request ID, helmet, CORS, raw HTTP concerns |
| 2 | Guards | Global, controller, route | Authentication, authorization |
| 3 | Interceptors (before) | Global, controller, route | Start timers, check cache |
| 4 | Pipes | Global, controller, route, then route parameters | Validation and transformation |
| 5 | Handler and services | | Business logic |
| 6 | Interceptors (after) | Route, controller, global | Map response, log latency |
| 7 | Exception filters (on error) | Route, controller, global; first match only | Error response shape |

Interceptors resolve "first in, last out": the outermost (global) interceptor starts first and finishes last, like layers of an onion.

### A concrete route

```ts title="orders/orders.controller.ts"
import { Body, Controller, Post, UseFilters, UseGuards, UseInterceptors, UsePipes, ValidationPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { LoggingInterceptor } from '../common/interceptors/logging.interceptor';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderExceptionFilter } from './order-exception.filter';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
@UseInterceptors(LoggingInterceptor)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @Roles(['buyer'])
  @UseGuards(RolesGuard)
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @UseFilters(OrderExceptionFilter)
  create(@Body() dto: CreateOrderDto) {
    return this.orders.create(dto);
  }
}
```

For `POST /orders` the sequence is: global middleware, then `OrdersModule` middleware, then global guards, `JwtAuthGuard`, `RolesGuard`, then global interceptors, `LoggingInterceptor`, then global pipes, the route `ValidationPipe`, then `create()`. The response then passes back through `LoggingInterceptor` and the global interceptors. If `create()` throws, `OrderExceptionFilter` gets the first chance; global filters only see the error if that filter's `@Catch()` doesn't match it.

### What throws where

| Thrown by | Result |
| --- | --- |
| A guard returning `false` | `ForbiddenException` (403) |
| A guard throwing `UnauthorizedException` | 401 |
| A pipe | Usually `BadRequestException` (400) and the handler never runs |
| The handler or a service | Goes through the interceptors' error path, then filters |
| Middleware | Only global filters apply |
| Any unknown error | Built-in filter returns 500 `Internal server error` |

### Pitfalls

- **Interceptors see unvalidated input**: they run before pipes.
- **Guards can't see the DTO**: pipes haven't run, so authorization that depends on the body belongs in the service.
- **Auth then validation**: a request with no token and a bad body gets 401, not 400, because guards run before pipes.
- **Filters don't chain**: a route-level filter that catches an error stops controller and global filters from seeing it.
