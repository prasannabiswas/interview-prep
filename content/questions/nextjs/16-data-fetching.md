---
id: nextjs-data-fetching
title: In an App Router project, when do you fetch data in a Server Component and when do you fetch it on the client?
alsoAsked: How do you fetch data in Next.js?
followUps:
  - q: Two components on the same page need the current user. Do you fetch it twice?
    a: >-
      You can call the same function in both. Identical `fetch` calls during one render are deduplicated by request
      memoization, and for database or ORM calls you wrap the function in React's `cache()` so it runs once per request.
  - q: How do you avoid a request waterfall in a Server Component?
    a: >-
      Sequential `await`s run one after another. Start independent requests together with `Promise.all`, or move slow
      parts into their own components wrapped in `<Suspense>` so each streams in when its data is ready.
  - q: Is `fetch` in a Server Component cached by default?
    a: >-
      Not since Next.js 15: a fetch is uncached unless you pass `cache: 'force-cache'` or `next: { revalidate }`. A
      route with no request-time APIs is still prerendered at build, though, so its data is frozen into the HTML until
      the route is revalidated.
difficulty: medium
tags: [data-fetching]
order: 16
answer: >-
  In App Router, I prefer fetching data in Server Components when possible because it avoids unnecessary client
  JavaScript and improves performance. For interactive client-only data, I fetch inside Client Components using
  `useEffect` or a library like React Query/SWR.
---

### Definition

In Next.js App Router, data can be fetched in Server Components using `fetch`, ORM/database calls, or async functions. The official docs say Server Components can fetch data using async I/O such as the `fetch` API or an ORM/database.

### Server Component fetch

```tsx title="app/users/page.tsx"
type User = {
  id: number;
  name: string;
};

async function getUsers(): Promise<User[]> {
  const response = await fetch("https://jsonplaceholder.typicode.com/users");
  return response.json();
}

export default async function UsersPage() {
  const users = await getUsers();

  return (
    <div>
      {users.map((user) => (
        <p key={user.id}>{user.name}</p>
      ))}
    </div>
  );
}
```

### Client Component fetch

```tsx
"use client";

import { useEffect, useState } from "react";

type User = {
  id: number;
  name: string;
};

export default function UsersClient() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    async function fetchUsers(): Promise<void> {
      const response = await fetch("/api/users");
      const data: User[] = await response.json();
      setUsers(data);
    }

    fetchUsers();
  }, []);

  return (
    <div>
      {users.map((user) => (
        <p key={user.id}>{user.name}</p>
      ))}
    </div>
  );
}
```
