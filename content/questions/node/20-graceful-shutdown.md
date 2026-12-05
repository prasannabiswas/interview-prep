---
id: node-graceful-shutdown
title: Kubernetes sends `SIGTERM` on every deploy. How do you shut a Node server down without dropping in-flight requests?
followUps:
  - q: Why do some pods still receive requests after they get `SIGTERM`?
    a: >-
      Removing a pod from Service endpoints and load balancer targets happens asynchronously, in parallel with sending
      `SIGTERM`, so for a few seconds new traffic can still arrive. The usual fix is to keep serving for a short delay,
      with a `preStop` sleep hook or by waiting a few seconds after failing readiness, before calling `server.close()`.
  - q: What goes wrong with keep-alive connections during shutdown?
    a: >-
      `server.close()` stops new connections but waits for existing ones, and an idle keep-alive socket can stay open
      until it times out. Since Node 19, `server.close()` also closes idle connections, and `closeIdleConnections()` and
      `closeAllConnections()` finish the job. Separately, set `server.keepAliveTimeout` above the load balancer's idle
      timeout, or the balancer may reuse a socket Node has just closed and return 502s.
  - q: Why does `npm start` as the container command break graceful shutdown?
    a: >-
      The signal goes to the container's PID 1. If that is npm or a shell, it may not forward `SIGTERM` to the Node
      child, so your handler never runs and Kubernetes sends `SIGKILL` after the grace period. Use the exec form
      `CMD ["node", "dist/server.js"]`, or an init such as `tini` (`docker run --init`). A process running as PID 1 also
      gets no default signal behaviour, so Node must register its own handlers.
difficulty: hard
tags: [architecture, networking, senior]
order: 20
answer: >-
  On `SIGTERM` I stop taking new work and let current work finish: mark the readiness check as failing so the load
  balancer stops routing to the pod, wait a few seconds for that to take effect, then call `server.close()` so no new
  connections are accepted while in-flight requests complete. After that I close the rest in reverse order of startup,
  such as queue consumers, Redis and the database pool, flush logs and exit with code 0. Because a slow client could hold
  this open forever, a hard timeout shorter than Kubernetes' `terminationGracePeriodSeconds` (30 seconds by default)
  force-closes connections and exits with a non-zero code. I also make sure the signal actually reaches Node, by
  running `node` directly as the container command instead of through `npm start`.
---

### The sequence

| Time | What happens |
| --- | --- |
| 0 s | `SIGTERM` arrives; readiness starts returning 503 |
| 0–5 s | Endpoints and load balancer stop sending new traffic; the server still serves |
| 5 s | `server.close()`: stop accepting connections, wait for in-flight requests |
| ~6 s | Close queue workers, Redis and the DB pool; flush logs; exit 0 |
| 25 s | Safety net: force-close remaining connections, exit 1 |
| 30 s | Kubernetes sends `SIGKILL` if the process is still alive |

### Implementation

```js title="server.mjs"
import express from 'express';
import { setTimeout as sleep } from 'node:timers/promises';
import { pool } from './db.mjs';

const app = express();
let shuttingDown = false;

app.get('/healthz/ready', (req, res) => {
  res.status(shuttingDown ? 503 : 200).end();
});

const server = app.listen(3000);
server.keepAliveTimeout = 65_000;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, draining`);

  const force = setTimeout(() => {
    console.error('drain timed out, forcing exit');
    server.closeAllConnections();
    process.exit(1);
  }, 25_000);
  force.unref();

  await sleep(5_000);
  await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  await pool.end();

  clearTimeout(force);
  console.log('shutdown complete');
  process.exit(0);
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
```

`keepAliveTimeout` is set above a typical 60-second load balancer idle timeout to avoid 502s from reused sockets. The forced-exit timer is `unref()`ed so it never keeps the process alive by itself.

### Container and Kubernetes settings

```dockerfile title="Dockerfile"
CMD ["node", "dist/server.js"]
```

```yaml title="deployment.yaml"
spec:
  terminationGracePeriodSeconds: 30
  containers:
    - name: api
      readinessProbe:
        httpGet:
          path: /healthz/ready
          port: 3000
        periodSeconds: 5
```

Keep the readiness probe (can this pod take traffic?) separate from the liveness probe (is the process stuck?). Failing liveness during shutdown makes Kubernetes kill the pod early.

### Beyond HTTP

- **Queue workers** should stop pulling new jobs and finish the current one; BullMQ's `worker.close()` does this.
- **WebSockets** don't finish on their own: tell clients to reconnect elsewhere, then close them.
- **Scheduled timers** that keep the loop alive should be cleared or `unref()`ed.

### Pitfalls

- **Calling `process.exit()` straight away** in the signal handler, which drops every in-flight request.
- **No hard timeout**, so one hung connection holds the deploy until `SIGKILL`.
- **Closing the database before the server**, so in-flight requests fail at the very end.
- **`npm start` or a shell-form `CMD`** swallowing the signal.
