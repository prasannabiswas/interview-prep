---
id: node-rest-api-design
title: Design the endpoints for an orders resource. How do you choose status codes, keep retries safe, paginate and version the API?
followUps:
  - q: What is the difference between 401 and 403?
    a: >-
      401 Unauthorized means the request has no valid credentials, so the client should log in or refresh its token;
      despite the name, it is about authentication. 403 Forbidden means the server knows who you are, but you are not
      allowed to do this. Some APIs return 404 instead of 403 for resources a user should not even know exist.
  - q: Why is cursor pagination better than offset pagination for large tables?
    a: >-
      `OFFSET 100000` makes the database read and discard 100,000 rows, so deep pages get slower, and rows inserted or
      deleted while a user pages cause duplicates or gaps. A cursor such as the `created_at` and `id` of the last item
      becomes an indexed `WHERE (created_at, id) < ($1, $2)` query that stays fast and stable. Offset is still fine for
      small admin tables where users jump to page 7.
  - q: PUT or PATCH to update an order's delivery address?
    a: >-
      PATCH, because it sends only the fields that change. PUT replaces the whole resource with the request body, so a
      client that leaves out a field wipes it. PUT is idempotent by definition; PATCH can be, but isn't guaranteed to
      be, for example with an "add 1 to quantity" patch.
difficulty: easy
tags: [networking, architecture]
order: 14
answer: >-
  I model orders as a resource: `GET /v1/orders` to list, `POST /v1/orders` to create, and `GET`, `PATCH` and `DELETE`
  on `/v1/orders/:id`, with non-CRUD actions as sub-resources such as `POST /v1/orders/:id/cancel`. Status codes carry
  meaning: 200, or 201 with a `Location` header for a create, 204 for no body, 400 or 422 for bad input, 401 versus 403
  for unauthenticated versus forbidden, 404, 409 for conflicts and 429 for rate limits. GET, PUT and DELETE are
  idempotent but POST is not, so for orders and payments I accept an `Idempotency-Key` header and replay the stored
  result on a retry. Lists use cursor pagination with a capped `limit`, and the version lives in the URL, so breaking
  changes ship as `/v2` while old clients keep working.
---

### Endpoints

| Method and path | Meaning | Success | Idempotent? |
| --- | --- | --- | --- |
| `GET /v1/orders?status=paid&limit=20&cursor=…` | List, filtered | 200 | Yes |
| `POST /v1/orders` | Create | 201 + `Location` | No, so use an `Idempotency-Key` |
| `GET /v1/orders/:id` | Read one | 200 | Yes |
| `PATCH /v1/orders/:id` | Partial update | 200 | Not guaranteed |
| `DELETE /v1/orders/:id` | Delete | 204 | Yes |
| `POST /v1/orders/:id/cancel` | Action | 200 | Make it idempotent (cancelling twice is a no-op) |

Use plural nouns, no verbs in paths (not `/getOrders`), and nest only one level (`/v1/customers/:id/orders`).

### Status codes worth knowing cold

| Code | Use it when |
| --- | --- |
| 200 OK | Success with a body |
| 201 Created | A resource was created; add a `Location` header |
| 202 Accepted | Work was queued, such as a large export |
| 204 No Content | Success with no body, such as a delete |
| 400 Bad Request | Malformed JSON or failed validation |
| 401 Unauthorized | Missing or invalid credentials |
| 403 Forbidden | Authenticated, but not allowed |
| 404 Not Found | No such resource (or hidden from this user) |
| 409 Conflict | Duplicate email, version mismatch, invalid state change |
| 422 Unprocessable Content | Well-formed but semantically invalid input (some teams use 400 for all validation) |
| 429 Too Many Requests | Rate limited; send `Retry-After` |
| 500 Internal Server Error | Unexpected bug |
| 503 Service Unavailable | Overloaded, in maintenance or draining |

Return errors in one consistent shape, for example `{ "error": "ORDER_NOT_FOUND", "message": "…" }` or the RFC 9457 `application/problem+json` format, so clients can branch on a stable code.

### Safe retries with an idempotency key

Mobile networks drop responses. If the client retries `POST /v1/orders` after a timeout, it must not create two orders.

```js title="idempotency.mjs"
app.post('/v1/orders', async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key) return res.status(400).json({ error: 'IDEMPOTENCY_KEY_REQUIRED' });

  const cacheKey = `idem:${req.user.id}:${key}`;
  const claimed = await redis.set(cacheKey, 'pending', { NX: true, EX: 86_400 });

  if (!claimed) {
    const saved = await redis.get(cacheKey);
    if (saved === 'pending') return res.status(409).json({ error: 'REQUEST_IN_PROGRESS' });
    const { status, body } = JSON.parse(saved);
    return res.status(status).json(body);
  }

  try {
    const order = await orders.create(req.user.id, req.body);
    await redis.set(cacheKey, JSON.stringify({ status: 201, body: order }), { EX: 86_400 });
    res.status(201).location(`/v1/orders/${order.id}`).json(order);
  } catch (err) {
    await redis.del(cacheKey);
    throw err;
  }
});
```

`SET ... NX` claims the key atomically, so two simultaneous retries can't both create an order. A unique constraint in the database on `(user_id, idempotency_key)` is a good second line of defence.

### Pagination response

```json title="GET /v1/orders?limit=2"
{
  "data": [
    { "id": "ord_93", "total": 49900, "createdAt": "2026-11-30T10:15:00Z" },
    { "id": "ord_92", "total": 12000, "createdAt": "2026-11-30T09:02:00Z" }
  ],
  "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI2LTExLTMwVDA5OjAyOjAwWiIsImlkIjoib3JkXzkyIn0"
}
```

The cursor is an opaque, base64url-encoded position. Cap `limit` (for example at 100) so nobody can request a million rows.

### Versioning options

| Style | Example | Trade-off |
| --- | --- | --- |
| URL path | `/v1/orders` | Most visible and easiest to route and cache; the common choice |
| Header | `Accept: application/vnd.shop.v2+json` | Clean URLs, but harder to test and debug |
| Query string | `/orders?version=2` | Easy, but easy to forget and messy for caching |

Additive changes, such as new optional fields or new endpoints, don't need a new version; removing or renaming fields does.
