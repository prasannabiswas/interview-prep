---
id: node-sessions-vs-jwt
title: Sessions or JWTs for your web app's login? Walk through the trade-offs, and how you would store the passwords.
followUps:
  - q: Where should a browser app keep a JWT?
    a: >-
      Preferably in an `HttpOnly`, `Secure`, `SameSite` cookie, so JavaScript, and therefore an XSS payload, cannot
      read it, plus CSRF protection where `SameSite=Lax` is not enough. `localStorage` is readable by any script on the
      page, so one XSS bug leaks every token. Keeping the access token in memory and the refresh token in an `HttpOnly`
      cookie is another common pattern.
  - q: How do refresh token rotation and reuse detection work?
    a: >-
      Each time the client uses a refresh token, the server issues a new access token and a new refresh token and marks
      the old refresh token as used. If a used refresh token is ever presented again, someone has stolen it, so the
      server revokes the whole token family and forces a new login. This needs server-side storage, which is why
      "stateless JWT" auth rarely stays fully stateless.
  - q: Why is bcrypt or Argon2 better than SHA-256 with a salt?
    a: >-
      SHA-256 is designed to be fast, so a GPU can test billions of guesses per second against a leaked hash. bcrypt,
      scrypt and Argon2id have tunable work factors, and Argon2id and scrypt are also memory-hard, so every guess is
      expensive. bcrypt only uses the first 72 bytes of a password, one reason OWASP recommends Argon2id for new
      systems.
difficulty: medium
tags: [auth, security]
order: 15
answer: >-
  With server-side sessions, the server stores session data, usually in Redis, and the browser holds only a random
  session ID in an `HttpOnly`, `Secure`, `SameSite` cookie; logout and revocation are instant because you delete the
  record. A JWT is a signed token that carries the claims itself, so any service with the key can verify it without a
  lookup, but it cannot be revoked before it expires. For a browser app talking to its own backend I default to
  sessions; for mobile clients or several APIs I use short-lived access JWTs with rotating refresh tokens. Passwords are
  never encrypted or stored with a fast hash: I hash them with Argon2id or bcrypt, which are deliberately slow and
  salted, and check them with the library's `verify` function.
---

### Sessions vs JWTs

| | Server-side session | JWT access token |
| --- | --- | --- |
| Client holds | Random, meaningless session ID | Signed token containing claims (user ID, role, expiry) |
| Server state | Session store (Redis or a database) | None needed to verify |
| Logout and revocation | Delete the session; immediate | Wait for expiry, or keep a denylist (state again) |
| Horizontal scaling | All instances share the store | Any instance with the key can verify |
| Size per request | Small cookie | Larger token on every request |
| Good fit | Browser app with one backend | Mobile apps, service-to-service calls, multiple APIs |

Both need TLS, and both are only as safe as where the client stores them.

### Hashing passwords

```ts title="passwords.ts"
import argon2 from 'argon2';

export function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id });
}

export function verifyPassword(storedHash: string, plain: string): Promise<boolean> {
  return argon2.verify(storedHash, plain);
}
```

The output string, such as `$argon2id$v=19$m=65536,t=3,p=4$…`, includes the algorithm, the cost parameters and a random salt, so you store just that one column, and you can raise the cost later and rehash on the next successful login. Both the `argon2` and `bcrypt` packages run on libuv's thread pool, so a login spike can queue other pool work behind them.

### Issuing and verifying a short-lived JWT

```ts title="tokens.ts"
import { SignJWT, jwtVerify } from 'jose';

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

export function signAccessToken(userId: string, role: string): Promise<string> {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secret);
}

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
  return payload;
}
```

Pinning `algorithms` stops algorithm-confusion attacks, such as a token that claims `alg: none`. When several services verify tokens, an asymmetric algorithm such as `RS256` or `EdDSA` lets them verify with a public key while only the auth service holds the private key.

### Login flow checklist

- Rate-limit the login route by IP and by account.
- Return the same "Invalid email or password" message whether or not the email exists.
- Regenerate the session ID after login to prevent session fixation.
- Set cookies with `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`) and a sensible `Max-Age`.

### Pitfalls

- **Putting secrets in a JWT.** The payload is base64url-encoded, not encrypted; anyone can read it.
- **Long-lived JWTs with no revocation plan.** A stolen 30-day token works for 30 days.
- **Storing tokens in `localStorage`.**
- **Comparing hashes or tokens with `===`.** Use the library's `verify` or `crypto.timingSafeEqual`.
