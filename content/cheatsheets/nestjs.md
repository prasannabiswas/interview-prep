| Topic | One-line answer |
| --- | --- |
| NestJS | TypeScript framework on Express (default, Express 5 in v11) or Fastify that adds modules, DI and decorators. |
| Module | `@Module()` groups controllers and providers; providers are private unless listed in `exports`. |
| Controller | Maps routes to handler methods; keep it thin and delegate to services. |
| Provider | Anything injectable (`@Injectable()` services, repositories, factories), registered under a token. |
| Dependency injection | Nest reads `design:paramtypes` metadata and injects the provider registered for each constructor type. |
| "Can't resolve dependencies (?)" | The token at that index isn't in the module's scope: not provided, not exported, not imported, or an interface. |
| Custom providers | `useValue` constants or mocks, `useClass` pick an implementation, `useFactory` build (async OK), `useExisting` alias. |
| Interface tokens | Interfaces are erased; inject with a symbol and `@Inject(TOKEN)`, or use an abstract class. |
| `@Global()` | Exports visible everywhere without importing; keep it for config, logging, database. |
| Dynamic modules | `forRoot` once per app, `register` per importer, `forFeature` per feature; `Async` variants take `useFactory` + `inject`. |
| `ConfigurableModuleBuilder` | Generates the options token plus sync and async `register`/`forRoot` methods. |
| Scopes | DEFAULT singleton, REQUEST per request, TRANSIENT per consumer. |
| Request scope cost | Bubbles up to every dependent; prefer `AsyncLocalStorage` for per-request data. |
| Request lifecycle | Middleware → guards → interceptors (before) → pipes → handler → interceptors (after) → filters on error. |
| Order within a layer | Guards, interceptors, pipes: global → controller → route; filters: route → controller → global. |
| Middleware | Express-style `(req, res, next)`; no handler metadata; request IDs, helmet, CORS. |
| Guard | `canActivate()` returns boolean; `false` means 403; authentication and roles. |
| Interceptor | Wraps `next.handle()` with RxJS: logging, response mapping, caching, timeouts. |
| Pipe | Transforms or validates one argument; `ParseIntPipe`, `ValidationPipe`. |
| `ValidationPipe` | `whitelist` strips, `forbidNonWhitelisted` rejects unknown fields, `transform` gives DTO instances. |
| Exception filters | `@Catch()` turns errors into responses; register with `APP_FILTER` for DI; filters don't chain. |
| JWT auth | Global guard verifies the bearer token and sets `request.user`; `@Public()` via `SetMetadata` + `Reflector`. |
| RBAC | `Reflector.createDecorator<Role[]>()` + `RolesGuard` with `getAllAndOverride([handler, class])`, run after auth. |
| Config | `ConfigModule.forRoot({ isGlobal, validate })` fails fast; typed `ConfigService<Env, true>`, `registerAs`. |
| Transactions | Share one handle: TypeORM `dataSource.transaction(manager)`, Prisma `$transaction(tx)`. |
| Circular dependency | `forwardRef(() => X)` on both sides is a patch; extract a module or use events. |
| Graceful shutdown | `app.enableShutdownHooks()`; `onModuleDestroy` stop work, `onApplicationShutdown` close pools. |
| Testing | `Test.createTestingModule` + `overrideProvider().useValue()`; e2e with `createNestApplication` and Supertest. |
| Microservices | `@MessagePattern` + `send()` (cold, reply) vs `@EventPattern` + `emit()` (hot, no reply). |
| Swagger | `DocumentBuilder` + `SwaggerModule.setup()`; CLI plugin adds `@ApiProperty` to `*.dto.ts` files. |
