---
id: nextjs-api-routes
title: Your Next.js app needs a webhook endpoint and a contact-form backend. How would you build them without a separate server?
alsoAsked: What are API Routes?
followUps:
  - q: Route handler or Server Action, which do you pick for a form submission?
    a: >-
      For a mutation triggered from your own UI, a Server Action is simpler: no endpoint to define, it works with `<form
      action>` and it can revalidate the cache in the same step. Use a route handler when something outside your React
      UI calls it, such as a webhook, a mobile app or a third party. Either way, check auth inside, because Server
      Actions are public POST endpoints too.
  - q: Should a Server Component call your own `/api` route to get its data?
    a: >-
      No. Both run on the server, so it adds an extra HTTP round trip and needs an absolute URL, which breaks at build
      time. Call the data function or database directly from the Server Component; route handlers are for clients
      outside the server.
  - q: Are `GET` route handlers cached?
    a: >-
      Not by default since Next.js 15: a `GET` handler runs on every request unless you opt it into static rendering,
      for example with `export const dynamic = 'force-static'`. Handlers for other methods always run per request.
difficulty: easy
tags: [routing, networking]
order: 7
answer: >-
  API routes or route handlers let us create backend endpoints inside Next.js. They are useful for form submission,
  authentication, webhooks, small backend logic, or connecting frontend to database/services.
---

### Definition

API routes allow you to create backend endpoints inside a Next.js application. In the Pages Router, these are called API Routes. In the App Router, the equivalent is called Route Handlers, and Next.js says Route Handlers are available inside the `app` directory and are equivalent to API Routes in the `pages` directory.

### Real-life scenario

A contact form can submit data to a Next.js backend endpoint without needing a separate Express server.

### App Router route handler example

```ts title="app/api/users/route.ts"
import { NextResponse } from "next/server";

type User = {
  id: number;
  name: string;
};

export async function GET(): Promise<NextResponse<User[]>> {
  const users: User[] = [
    { id: 1, name: "Surya" },
    { id: 2, name: "Rahul" },
  ];

  return NextResponse.json(users);
}
```

Request URL: `/api/users`
