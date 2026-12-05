---
id: nestjs-dynamic-modules
title: How would you build a reusable module that takes its config at import time, with both `forRoot` and `forRootAsync`?
followUps:
  - q: What does `forFeature` usually add on top of `forRoot`?
    a: >-
      It reuses what `forRoot` set up, such as a connection, and registers feature-specific providers only in the
      calling module. `TypeOrmModule.forFeature([User])` is the classic example: it creates a `Repository<User>`
      provider in the module that asks for it.
  - q: After upgrading to NestJS 11, a dynamic module started creating duplicate instances in tests. Why?
    a: >-
      NestJS 11 decides whether two modules are the same by object reference instead of hashing their metadata, so two
      separate `SomeModule.forRoot(opts)` calls now produce two modules. Assign the result to a constant and import that
      constant wherever you need it.
  - q: How do you make a `ConfigurableModuleBuilder` module optionally global?
    a: >-
      Chain `setExtras({ isGlobal: false }, (definition, extras) => ({ ...definition, global: extras.isGlobal }))`.
      Consumers pass `isGlobal: true` to `forRoot`, and the flag stays out of the options object your service
      receives.
difficulty: hard
tags: [architecture, senior]
order: 6
answer: >-
  A dynamic module is a static method that returns a `DynamicModule` object with `module`, `providers`, `exports` and
  optionally `imports` and `global`, so the importer's options become a provider, usually under an options token. By
  convention `forRoot` configures something once for the whole app, `register` configures it per importing module,
  and `forFeature` adds per-feature pieces on top of a `forRoot`. Each has an `Async` variant that accepts `useFactory`
  with `inject` and `imports`, so the options can come from `ConfigService` after config has loaded. Rather than
  hand-writing both variants, I use `ConfigurableModuleBuilder`, which generates the options token and the sync and
  async methods.
---

### Definition

A **static module** always provides the same thing. A **dynamic module** is configured by its importer: the static method returns metadata that extends the module's own `@Module()` metadata at import time.

| Method | Convention | Example |
| --- | --- | --- |
| `forRoot()` / `forRootAsync()` | Configure once for the whole app | `TypeOrmModule.forRoot()`, `ConfigModule.forRoot()` |
| `register()` / `registerAsync()` | Configure per importing module | `JwtModule.register()`, `ClientsModule.register()` |
| `forFeature()` | Feature-specific additions on top of `forRoot` | `TypeOrmModule.forFeature([User])` |

### Hand-written `forRoot`

```ts title="sms/sms.module.ts (hand-written)"
import { DynamicModule, Module } from '@nestjs/common';
import { SMS_OPTIONS, SmsModuleOptions } from './sms.options';
import { SmsService } from './sms.service';

@Module({})
export class SmsModule {
  static forRoot(options: SmsModuleOptions): DynamicModule {
    return {
      module: SmsModule,
      providers: [{ provide: SMS_OPTIONS, useValue: options }, SmsService],
      exports: [SmsService],
    };
  }
}
```

Writing `forRootAsync` by hand means accepting `useFactory`, `useClass` and `useExisting` variants and turning each into a provider. That is the boilerplate the builder removes.

### With `ConfigurableModuleBuilder`

```ts title="sms/sms.module-definition.ts"
import { ConfigurableModuleBuilder } from '@nestjs/common';

export interface SmsModuleOptions {
  apiKey: string;
  senderId: string;
}

export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<SmsModuleOptions>().setClassMethodName('forRoot').build();
```

```ts title="sms/sms.module.ts"
import { Module } from '@nestjs/common';
import { ConfigurableModuleClass } from './sms.module-definition';
import { SmsService } from './sms.service';

@Module({
  providers: [SmsService],
  exports: [SmsService],
})
export class SmsModule extends ConfigurableModuleClass {}
```

```ts title="sms/sms.service.ts"
import { Inject, Injectable } from '@nestjs/common';
import { MODULE_OPTIONS_TOKEN, type SmsModuleOptions } from './sms.module-definition';

@Injectable()
export class SmsService {
  constructor(@Inject(MODULE_OPTIONS_TOKEN) private readonly options: SmsModuleOptions) {}
}
```

```ts title="app.module.ts"
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SmsModule } from './sms/sms.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SmsModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        apiKey: config.getOrThrow<string>('SMS_API_KEY'),
        senderId: config.getOrThrow<string>('SMS_SENDER_ID'),
      }),
    }),
  ],
})
export class AppModule {}
```

### Pitfalls

- **Reading `process.env` in `forRoot`**: values may not be loaded yet; use the async variant with `ConfigService`.
- **Forgetting `exports`**: the returned `exports` decide what importers can inject, not the class decorator alone.
- **Global by accident**: `global: true` in a library module leaks its providers everywhere; make it opt-in.
