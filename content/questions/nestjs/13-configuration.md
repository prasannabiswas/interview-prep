---
id: nestjs-configuration
title: How do you stop the app from booting with a missing `DATABASE_URL`, and keep config typed instead of reading `process.env` everywhere?
followUps:
  - q: If `PORT` is set both in `.env` and in the real environment, which one wins?
    a: >-
      The real environment variable. dotenv doesn't overwrite variables that already exist, so values set by the shell,
      Docker or Kubernetes beat the file. With several `envFilePath` entries, the first file that defines a key wins.
  - q: Why use `forRootAsync` in other modules instead of reading `process.env` at the top of a file?
    a: >-
      Top-level reads run at import time, possibly before `ConfigModule` has loaded and validated `.env`, so they can be
      `undefined`. `TypeOrmModule.forRootAsync({ inject: [ConfigService], useFactory })` waits for the validated config.
  - q: What changed in `ConfigService.get` with NestJS 11 (`@nestjs/config` v4)?
    a: >-
      `get` now checks internal configuration (from `load` factories) first, then validated environment variables, then
      `process.env`, so custom config takes precedence over env vars. The new `skipProcessEnv` option stops `get` from
      reading `process.env` at all, and `ignoreEnvVars` was deprecated in favour of `validatePredefined`.
difficulty: medium
tags: [architecture, security]
order: 13
answer: >-
  I use `@nestjs/config`. `ConfigModule.forRoot({ isGlobal: true, validate })` loads `.env` files and real environment
  variables, and the `validate` function (class-validator with `plainToInstance` and `validateSync`, or a Joi
  `validationSchema`) runs at startup, so a missing or malformed variable throws and the app never starts listening.
  Services inject `ConfigService<Env, true>` and read values with `get('PORT', { infer: true })` or `getOrThrow()`.
  Related settings are grouped with `registerAs('database', ...)` and injected as `ConfigType<typeof databaseConfig>`.
  Secrets come from the platform's environment or a secret manager, never from a committed `.env`.
---

### Validate once, at startup

```ts title="config/env.validation.ts"
import { plainToInstance } from 'class-transformer';
import { IsEnum, IsInt, IsString, IsUrl, Max, Min, MinLength, validateSync } from 'class-validator';

enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export class Env {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv;

  @IsInt()
  @Min(0)
  @Max(65535)
  PORT: number;

  @IsUrl({ protocols: ['postgres', 'postgresql'], require_tld: false })
  DATABASE_URL: string;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;
}

export function validate(config: Record<string, unknown>): Env {
  const validated = plainToInstance(Env, config, { enableImplicitConversion: true });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validated;
}
```

```ts title="app.module.ts"
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import databaseConfig from './config/database.config';
import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [databaseConfig],
      validate,
    }),
  ],
})
export class AppModule {}
```

### Reading config with types

```ts title="config/database.config.ts"
import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  poolSize: Number(process.env.DB_POOL_SIZE ?? 10),
}));
```

```ts title="orders/orders.service.ts"
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService, type ConfigType } from '@nestjs/config';
import databaseConfig from '../config/database.config';
import type { Env } from '../config/env.validation';

@Injectable()
export class OrdersService {
  constructor(
    private readonly config: ConfigService<Env, true>,
    @Inject(databaseConfig.KEY) private readonly db: ConfigType<typeof databaseConfig>,
  ) {}

  describe() {
    const port = this.config.get('PORT', { infer: true });
    return `port ${port}, pool ${this.db.poolSize}`;
  }
}
```

The second generic argument `true` tells TypeScript the values were validated, so `get` doesn't return `T | undefined`.

### Pitfalls

- **Boolean strings**: with implicit conversion, `"false"` becomes `true`; parse booleans explicitly with `@Transform`.
- **Committed secrets**: keep `.env` out of git and ship a `.env.example` with dummy values.
- **Logging config**: never log the whole config object at startup; it contains secrets.
- **Config read at import time**: values captured in top-level constants skip validation; read them through `ConfigService` or the `forRootAsync` variants.
