---
id: node-scaling-horizontally
title: Traffic grows tenfold. How do you scale a Node.js API, and what has to change in the code before you can add more instances?
followUps:
  - q: When do WebSockets need sticky sessions?
    a: >-
      Socket.IO's HTTP long-polling transport sends several requests for one session, and they must all reach the same
      instance, so the load balancer needs sticky sessions unless you force the WebSocket-only transport. Separately, to
      broadcast to users connected to other instances you need an adapter, such as the Redis adapter, that relays events
      between instances.
  - q: Is PM2 cluster mode still useful if you deploy to Kubernetes?
    a: >-
      Rarely. Kubernetes already restarts crashed containers, scales replicas and balances traffic, so PM2 inside a
      container adds a second supervisor that can hide crashes and complicates signal handling and memory limits. PM2
      shines on plain VMs, where it gives you clustering, restarts, log handling and zero-downtime reloads in one tool.
  - q: How do you stop a scheduled job from running ten times when you have ten instances?
    a: >-
      Take it out of the web process. Run it as a single scheduled job, such as a Kubernetes CronJob or a cloud
      scheduler, or use a queue such as BullMQ with repeatable jobs, which stores the schedule in Redis so only one
      worker picks up each run. A Redis lock with a TTL also works for simple cases.
difficulty: hard
tags: [architecture, performance, senior]
order: 19
answer: >-
  One Node process runs JavaScript on one core, so scaling means running many processes: several per machine with
  `cluster` or PM2 on VMs, or one per container with Kubernetes or ECS adding replicas, all behind a load balancer. That
  only works if the app is stateless, so before adding instances I move anything held in process memory into shared
  services: sessions and rate-limit counters into Redis, uploads into object storage such as S3, scheduled jobs into a
  queue or a single scheduler, and WebSocket broadcasts through a Redis-backed adapter. Then I look for the next
  bottleneck, which is usually the database: pool size multiplied by instance count, missing indexes and hot queries,
  handled with a connection pooler like PgBouncer, read replicas and caching.
---

### Vertical vs horizontal

| | Vertical (bigger machine) | Horizontal (more instances) |
| --- | --- | --- |
| How | More CPU and RAM for the same process | More processes behind a load balancer |
| Node specifics | Extra cores sit idle unless you run more processes | Natural fit: one process per core or per container |
| Limits | Hardware ceiling, single point of failure | Requires stateless instances and shared state |
| Failure | One instance down means an outage | One instance down means less capacity |

### Make it stateless first

| State in the process | Where it goes when you scale out |
| --- | --- |
| Sessions | Redis or a database session store (or JWTs) |
| In-memory cache | Redis; keep a small local LRU only for data that tolerates staleness |
| Rate-limit counters | A Redis-backed limiter store |
| Uploaded files on local disk | S3 or other object storage |
| `setInterval` or cron jobs | A scheduler or a queue with repeatable jobs |
| WebSocket rooms and broadcasts | Redis adapter or a pub/sub broker |
| Slow work inside requests | A job queue and separate worker processes |

### A typical shape

```text
clients → load balancer ─┬─ api-1 ─┐
                         ├─ api-2 ─┼─→ Redis: sessions, cache, rate limits, queues
                         └─ api-3 ─┤
                                   ├─→ PgBouncer → Postgres primary (+ read replica)
                                   └─→ S3 for files
             workers (BullMQ) ─────┘   exports, emails, webhooks
```

### Running several processes on one VM

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'api',
      script: './dist/server.js',
      instances: 'max',
      exec_mode: 'cluster',
      max_memory_restart: '700M',
      env: { NODE_ENV: 'production' },
    },
  ],
};
```

`pm2 start ecosystem.config.cjs` starts one process per core, and `pm2 reload api` restarts them one by one without dropping traffic. On Kubernetes you would instead run one process per pod and scale replicas, often with a Horizontal Pod Autoscaler on CPU or request rate.

### Watch the multipliers

Twenty pods with a pool of 10 connections each can open 200 database connections, double PostgreSQL's default `max_connections` of 100. Size pools deliberately, put PgBouncer or a managed proxy in front, and load-test with tools such as k6 or autocannon to find the next bottleneck before users do.

### Pitfalls

- **Scaling a blocked event loop.** If one request does seconds of CPU work, more instances only hide it; fix it or move it to workers.
- **Local state that "works on one instance"**, such as in-memory sessions, which then log users out randomly behind a load balancer.
- **Health checks that lie.** A readiness check should fail when the instance can't serve, for example during shutdown.
- **Ignoring graceful shutdown**, which turns every deploy and autoscaling event into dropped requests.
