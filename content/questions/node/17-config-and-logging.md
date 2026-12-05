---
id: node-config-and-logging
title: How do you manage configuration and secrets across environments, and what makes a Node service's logs useful in production?
followUps:
  - q: Why not set `NODE_ENV=staging` on the staging servers?
    a: >-
      Many libraries, Express among them, only check whether `NODE_ENV` equals `production` and switch on behaviour
      such as view caching and less verbose errors. Anything else counts as development to them, so staging would
      behave differently from production. Keep `NODE_ENV=production` in every deployed environment and use a separate
      variable, such as `APP_ENV`, to tell staging from production.
  - q: Why log JSON to stdout instead of writing log files from the app?
    a: >-
      Containers and platforms such as Kubernetes, ECS or a PaaS already capture stdout and ship it to tools like
      CloudWatch, Loki, Elasticsearch or Datadog. Writing files inside a container brings rotation problems, lost logs
      when the container dies, and full disks. JSON lets those tools index fields such as `requestId`, `userId` and
      `statusCode` instead of grepping text.
  - q: How does the request ID reach logs written deep inside a service function?
    a: >-
      Through `AsyncLocalStorage` from `node:async_hooks`. A middleware calls `requestContext.run({ requestId }, next)`,
      and any code in that request's async chain can read it with `getStore()`. A logger `mixin` adds it to every line,
      so service code just calls `logger.info()` without passing `req` around.
difficulty: medium
tags: [tooling, monitoring, security]
order: 17
answer: >-
  I follow the twelve-factor approach: configuration comes from environment variables, loaded from a `.env` file only
  in local development (Node's built-in `--env-file` or `dotenv`), and from the platform or a secrets manager in staging
  and production. I read and validate all of it once at startup with a schema, so a missing `DATABASE_URL` fails the
  deploy immediately instead of failing a request at 3 a.m., and the rest of the code imports a typed `config` object
  instead of touching `process.env`. For logs I write structured JSON to stdout with a fast logger such as pino, with
  levels, a request ID on every line and redaction of passwords and tokens, and let the platform ship them to a log
  store where I can search by field.
---

### Where configuration comes from

| Environment | Source |
| --- | --- |
| Local development | `.env` file (gitignored) loaded with `node --env-file=.env`; an `.env.example` committed |
| CI and tests | CI variables or a committed `.env.test` with fake values |
| Staging and production | Platform environment variables; secrets from AWS Secrets Manager, SSM Parameter Store, Vault or Kubernetes secrets |

Same code and same build everywhere; only the environment changes.

### Validate once at startup

```ts title="config.ts"
import { z } from 'zod';

const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

const parsed = Env.safeParse(process.env);

if (!parsed.success) {
  console.error(`Invalid environment configuration:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const config = parsed.data;
```

Environment variables are always strings, so `z.coerce.number()` turns `"3000"` into `3000`; the classic bug is `if (process.env.FEATURE_ENABLED)` being true for the string `"false"`. Run it locally with `node --env-file=.env --watch src/server.ts`.

### Structured logging

```ts title="logger.ts"
import { AsyncLocalStorage } from 'node:async_hooks';
import pino from 'pino';
import { config } from './config.ts';

export const requestContext = new AsyncLocalStorage<{ requestId: string; userId?: string }>();

export const logger = pino({
  level: config.LOG_LEVEL,
  redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.token'],
  mixin: () => requestContext.getStore() ?? {},
});
```

```ts title="request-context.ts"
import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { requestContext } from './logger.ts';

export const withRequestContext: RequestHandler = (req, res, next) => {
  const requestId = req.get('x-request-id') ?? randomUUID();
  res.setHeader('x-request-id', requestId);
  requestContext.run({ requestId }, next);
};
```

A call like `logger.info({ orderId, totalPaise: 49900 }, 'order placed')` anywhere in that request then produces:

```json title="stdout"
{"level":30,"time":1764835200000,"requestId":"req-abc","orderId":"ord_123","totalPaise":49900,"msg":"order placed"}
```

### Log levels in practice

| Level | Use it for |
| --- | --- |
| `fatal` | The process is about to exit |
| `error` | A request or job failed and someone may need to act |
| `warn` | Something unexpected but handled: a retry, a fallback, a deprecated call |
| `info` | Business events and request summaries |
| `debug` / `trace` | Detail for troubleshooting; off in production by default |

### Pitfalls

- **Reading `process.env` all over the codebase**, so a typo returns `undefined` at run time instead of failing at startup.
- **Committing `.env` files**, or baking secrets into Docker images.
- **Logging whole request bodies or headers**, which leaks passwords, tokens and personal data.
- **`console.log` of huge objects** on hot paths; serialising them is synchronous and blocks the event loop.
- **Unstructured messages** like `"Order " + id + " failed"` that are hard to search and aggregate.
