---
id: node-api-security
title: A security review flags your Express API. Which attacks do you check for first, and what does each fix look like in Node?
followUps:
  - q: What is prototype pollution, and how does it happen in Node?
    a: >-
      Attacker-controlled keys such as `__proto__` or `constructor.prototype` reach a deep-merge or set-by-path helper,
      which then writes onto `Object.prototype`, so every object in the process inherits the property, for example
      `isAdmin: true`. Defend by validating input with a schema that rejects unknown keys, using `Map` or
      `Object.create(null)` for dictionaries, keeping merge utilities patched, and optionally running Node with
      `--disable-proto=delete`.
  - q: Does Node's permission model make it safe to run untrusted packages?
    a: >-
      No. Running with `--permission` and grants such as `--allow-fs-read` restricts what the process can touch, which
      limits the damage a compromised dependency can do, but the Node docs call it a seat belt for trusted code, not a
      sandbox against malicious code. Truly untrusted code needs a separate process with OS-level isolation, such as a
      locked-down container or a VM.
  - q: How do you reduce npm supply-chain risk?
    a: >-
      Commit the lockfile and install with `npm ci` so CI gets exactly the reviewed tree, run `npm audit` or a scanner
      such as Snyk or Socket, and keep dependencies few and current with Dependabot or Renovate. Disable install
      scripts where you can (`npm ci --ignore-scripts`, or pnpm 10+, which skips dependency build scripts unless you
      approve them), and review lockfile diffs for unexpected new packages.
difficulty: hard
tags: [security, senior]
order: 16
answer: >-
  I start with input: every body, query and path parameter is validated against a schema (zod, Joi or similar) that
  rejects unknown fields, which blocks most injection and mass-assignment bugs, and database access uses parameterised
  queries or an ORM, never string concatenation. Then the HTTP surface: `helmet` for security headers, a strict CORS
  allow-list, body size limits, and rate limiting on login and other expensive routes. Next, Node-specific risks:
  prototype pollution from merging untrusted JSON, command injection through `exec`, path traversal in file downloads,
  SSRF from user-supplied URLs and ReDoS from unsafe regexes. Finally supply chain and secrets: a committed lockfile,
  `npm ci` and `npm audit` in CI, few dependencies, and secrets injected from the environment or a secrets manager,
  never committed to the repo or written to logs.
---

### Threats and fixes

| Threat | What it looks like | Fix |
| --- | --- | --- |
| SQL injection | ``query(`... WHERE email = '${email}'`)`` | Parameterised queries: `query('... WHERE email = $1', [email])` |
| NoSQL injection | Body `{ "password": { "$ne": null } }` sent to MongoDB | Validate types, so an object is rejected where a string is expected |
| Mass assignment | `User.update(id, req.body)` lets a user set `role` | Pick allowed fields with a schema |
| Prototype pollution | `merge(settings, req.body)` with a `__proto__` key | Strict schemas, `Map` or `Object.create(null)`, patched libraries |
| Command injection | `exec('convert ' + filename)` | `execFile` or `spawn` with an argument array, no shell |
| Path traversal | `?name=../../etc/passwd` joined to an upload folder | `res.sendFile(name, { root })`, or resolve and check the prefix |
| SSRF | `fetch(req.body.webhookUrl)` reaching internal services or cloud metadata | Allow-list hosts, block private IP ranges, use an egress proxy |
| ReDoS | `/^(\w+\s?)*$/` run on a long user string | Simple or linear-time regexes, input length limits |
| Brute force and abuse | Unlimited login or OTP attempts | Rate limiting with a shared store such as Redis, lockouts |
| Missing headers | Clickjacking, MIME sniffing, no HSTS | `helmet()` |
| Secret leaks | `.env` committed, tokens in logs | Secrets manager, `.gitignore`, logger redaction |
| Supply chain | Malicious `postinstall` script in a dependency | Lockfile, `npm ci`, audits, ignore install scripts |

### A hardened baseline

```js title="app.mjs"
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';

const app = express();

app.use(helmet());
app.use(cors({ origin: ['https://app.example.com'], credentials: true }));
app.use(express.json({ limit: '50kb' }));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });

const LoginBody = z.strictObject({
  email: z.email(),
  password: z.string().min(8).max(128),
});

app.post('/v1/login', loginLimiter, async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'INVALID_BODY', issues: parsed.error.issues });
  }
  const { email, password } = parsed.data;
  // look up the user and verify the password hash
});
```

Sending `{ "password": { "$ne": null } }` now fails validation with a 400 instead of reaching the database. Behind several instances, give the rate limiter a Redis store so limits are shared.

### Prototype pollution in five lines

```js title="pollution.mjs"
function merge(target, source) {
  for (const key in source) {
    if (typeof source[key] === 'object') merge((target[key] ??= {}), source[key]);
    else target[key] = source[key];
  }
  return target;
}

merge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
console.log({}.isAdmin);  // true: every object in the process is now "admin"
```

`JSON.parse` creates `__proto__` as an ordinary key, and the naive merge then walks into `Object.prototype`.

### Path traversal check

```js title="download.mjs"
import path from 'node:path';

const UPLOAD_DIR = path.resolve('uploads');

app.get('/files/:name', (req, res) => {
  const filePath = path.resolve(UPLOAD_DIR, req.params.name);
  if (!filePath.startsWith(UPLOAD_DIR + path.sep)) return res.status(400).end();
  res.sendFile(filePath);
});
```

### Secrets

- Inject them as environment variables from the platform or a secrets manager (AWS Secrets Manager, SSM Parameter Store, Vault, Kubernetes secrets); commit only an `.env.example`.
- Validate them at startup, and never log `process.env` or full request headers.
- Rotate them, and use different secrets per environment.

### Pitfalls

- **Validating only on the frontend.** Anyone can call the API directly.
- **`cors({ origin: true, credentials: true })`**, which reflects any origin and allows credentialed requests from any site.
- **Detailed error messages** with SQL or stack traces sent to clients.
- **Running the app as root** in its container, which makes any exploit worse.
