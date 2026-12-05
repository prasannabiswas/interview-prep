---
id: nestjs-swagger-openapi
title: How do you keep Swagger docs in sync with your DTOs without hand-writing `@ApiProperty` on every field?
followUps:
  - q: Should Swagger UI be exposed in production?
    a: >-
      Usually not publicly. It advertises every endpoint and schema, so mount it only outside production or behind
      auth, and publish the JSON spec to an internal portal or client generator instead.
  - q: How can the frontend team benefit from the spec?
    a: >-
      Feed the JSON (for example `/docs-json`, or a file written during the build) into a generator such as
      `openapi-typescript` or Orval to get typed API clients. Diffing the spec in CI also catches breaking API changes
      before they ship.
  - q: Why does an update DTO built with `PartialType` show no properties in Swagger?
    a: >-
      It was imported from `@nestjs/mapped-types`, which doesn't copy Swagger metadata. Import `PartialType`,
      `PickType`, `OmitType` and `IntersectionType` from `@nestjs/swagger` instead.
difficulty: easy
tags: [networking, typescript]
order: 20
answer: >-
  `@nestjs/swagger` builds an OpenAPI document from controllers and DTO classes. `DocumentBuilder` sets the title,
  version and auth schemes, `SwaggerModule.createDocument()` scans the routes, and `SwaggerModule.setup('docs', app,
  documentFactory)` serves Swagger UI with the JSON spec at `/docs-json`. To avoid decorating every property, I enable
  the Swagger CLI plugin in `nest-cli.json`: at compile time it adds `@ApiProperty` to properties in `*.dto.ts` and
  `*.entity.ts` files, sets `required` from the `?` marker, and can read class-validator rules and comments. I still add
  `@ApiTags`, `@ApiBearerAuth` and explicit response types where inference isn't enough.
---

### Bootstrapping

```ts title="main.ts"
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Orders API')
      .setDescription('Buyer and seller order endpoints')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const documentFactory = () => SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, documentFactory);
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

Swagger UI is at `/docs` and the raw spec at `/docs-json`. Passing a factory means the document is only generated when it's requested.

### Let the CLI plugin do the repetitive part

```json title="nest-cli.json"
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "plugins": [
      {
        "name": "@nestjs/swagger",
        "options": { "classValidatorShim": true, "introspectComments": true }
      }
    ]
  }
}
```

With the plugin, this DTO is documented with no Swagger decorators at all:

```ts title="orders/dto/create-order.dto.ts"
import { IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateOrderDto {
  /** Listing being ordered */
  @IsUUID()
  listingId: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsOptional()
  @IsString()
  note?: string;
}
```

### What you still write by hand

```ts title="orders/orders.controller.ts"
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @ApiCreatedResponse({ type: OrderResponseDto })
  @ApiConflictResponse({ description: 'Listing is out of stock' })
  create(@Body() dto: CreateOrderDto): Promise<OrderResponseDto> {
    return this.orders.create(dto);
  }
}
```

| Decorator | Adds |
| --- | --- |
| `@ApiTags()` | Groups endpoints in the UI |
| `@ApiBearerAuth()` | Marks the endpoint as needing the bearer scheme from `addBearerAuth()` |
| `@ApiCreatedResponse`, `@ApiOkResponse`, `@ApiConflictResponse` | Documented status codes and response types |
| `@ApiProperty({ example })` | Examples, formats or descriptions the plugin can't infer |
| `@ApiHideProperty()` | Hides a property the plugin would otherwise document |

### Pitfalls

- **File suffixes**: the plugin only scans `*.dto.ts` and `*.entity.ts` unless you change `dtoFileNameSuffix`.
- **Stale builds**: after changing plugin options, delete `dist` and rebuild.
- **Interfaces as response types**: Swagger needs classes; a function returning an interface documents nothing.
- **Mapped types from the wrong package**: use the `@nestjs/swagger` versions so derived DTOs keep their docs.
