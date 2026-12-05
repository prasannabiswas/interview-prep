---
id: nestjs-validation-pipe
title: A client sends an extra `role` field in a sign-up body and it ends up in the database. How should `ValidationPipe` and DTOs have stopped it?
followUps:
  - q: Why must DTOs be classes and not interfaces?
    a: >-
      class-validator reads decorators stored on the class at run time, and `ValidationPipe` finds the class through the
      parameter's emitted type. Interfaces and generics are erased, so there is nothing to validate against. For the same
      reason, never import a DTO with `import type`.
  - q: How do you validate nested objects and arrays?
    a: >-
      Add `@ValidateNested()` together with `@Type(() => AddressDto)` from class-transformer so the nested plain object
      becomes a class instance; use `{ each: true }` for arrays of DTOs. For a body that is itself an array, use
      `ParseArrayPipe` with `items: CreateUserDto`, because TypeScript emits no metadata for `CreateUserDto[]`.
  - q: How do you avoid duplicating fields between create and update DTOs?
    a: >-
      Use mapped types: `PartialType(CreateUserDto)` for updates, plus `PickType`, `OmitType` and `IntersectionType`.
      Import them from `@nestjs/swagger` if the project uses Swagger so the docs inherit the properties, otherwise from
      `@nestjs/mapped-types`.
difficulty: medium
tags: [security, typescript]
order: 9
answer: >-
  `ValidationPipe` uses class-transformer to turn the body into the DTO class declared on the parameter and
  class-validator to check its decorators, such as `@IsEmail()` or `@Length()`. With `whitelist: true` it strips every
  property that has no validation decorator, so `role` never reaches the service, and `forbidNonWhitelisted: true`
  rejects the request with a 400 that names the unexpected field. `transform: true` passes a real DTO instance to the
  handler and converts route and query params to their declared types. I register it once globally with those options,
  and I never spread a request body into an entity: the bug in this scenario is usually a missing whitelist plus
  `repository.save({ ...body })`.
---

### Definition

A **DTO** (data transfer object) is a class describing the shape of incoming data. `ValidationPipe` validates the incoming value against that class and throws `BadRequestException` with readable messages if it fails, before the handler runs.

### Example

```ts title="users/dto/create-user.dto.ts"
import { IsEmail, IsOptional, IsString, Length } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(8, 72)
  password: string;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  name?: string;
}
```

```ts title="main.ts"
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

A body of `{ "email": "a@b.com", "password": "secret123", "role": "admin" }` now fails with `property role should not exist`.

### Query DTOs with conversion

```ts title="orders/dto/list-orders.query.ts"
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListOrdersQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sort: 'asc' | 'desc' = 'desc';
}
```

Query strings are always strings, so `@Type(() => Number)` converts them before `@IsInt()` runs. With `transform: true`, the defaults apply because the handler receives a real instance.

### Options worth knowing

| Option | Effect |
| --- | --- |
| `whitelist` | Strips properties without validation decorators |
| `forbidNonWhitelisted` | Throws instead of stripping (needs `whitelist`) |
| `transform` | Passes DTO instances to handlers and converts primitive params |
| `transformOptions: { enableImplicitConversion: true }` | Converts by declared TypeScript type without `@Type()` |
| `disableErrorMessages` | Hides validation details from clients |
| `exceptionFactory` | Builds a custom exception from the validation errors |
| `stopAtFirstError` | Reports only the first failing rule per property |

### Pitfalls

- **Implicit boolean conversion**: with `enableImplicitConversion`, the string `"false"` becomes `true`. Use an explicit `@Transform(({ value }) => value === 'true')` for boolean query params.
- **`@IsOptional()` allows `null`**: it skips the other validators for `null` as well as `undefined`.
- **Arrays at the top level**: `@Body() items: CreateItemDto[]` is not validated; use `ParseArrayPipe` or wrap it in a DTO.
- **Global pipes missing in tests**: pipes set in `main.ts` are not part of `AppModule`; register them with `APP_PIPE` or repeat them in e2e setup.
