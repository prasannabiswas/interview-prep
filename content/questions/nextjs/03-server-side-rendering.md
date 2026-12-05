---
id: nextjs-ssr
title: Why would you server-render a logged-in dashboard on every request instead of generating it once at build time?
alsoAsked: What is Server-Side Rendering?
followUps:
  - q: In the App Router, what makes a page render on every request?
    a: >-
      Using request-time data: `cookies()`, `headers()`, the `searchParams` prop, `connection()`, or a `fetch` with
      `cache: 'no-store'`. Without any of these, Next.js prerenders the route at build time even if it fetches data,
      which surprises people who expected SSR.
  - q: What are the downsides of rendering on every request?
    a: >-
      Every visit costs server time, and the HTML cannot be sent until the slowest awaited data call finishes, so one
      slow API delays the whole page. Stream the slow parts with `loading.tsx` or `<Suspense>` so the shell arrives
      first, and cache anything that is not user-specific.
  - q: If SSR sends complete HTML, why can't the user click anything straight away?
    a: >-
      The HTML is inert until the client JavaScript downloads and React hydrates it. With a large bundle there is a
      window where buttons are visible but do nothing, so keeping Client Components small directly shortens that gap.
difficulty: easy
tags: [rendering, data-fetching]
order: 3
answer: >-
  SSR means the server generates HTML at request time. It is useful for dynamic pages where data changes frequently,
  like dashboards, account pages, and personalized content.
---

### Definition

Server-side rendering, or SSR, means the HTML is generated on the server for every request. In the Pages Router, Next.js documents SSR as rendering page HTML on each request.

### Real-life scenario

A logged-in user dashboard should show fresh data every time the user opens it. SSR is useful because the page can be generated with latest data on the server.

### App Router example

```tsx title="app/users/page.tsx"
type User = {
  id: number;
  name: string;
};

async function getUsers(): Promise<User[]> {
  const response = await fetch("https://jsonplaceholder.typicode.com/users", {
    cache: "no-store",
  });

  return response.json();
}

export default async function UsersPage() {
  const users = await getUsers();

  return (
    <div>
      <h1>Users</h1>

      {users.map((user) => (
        <p key={user.id}>{user.name}</p>
      ))}
    </div>
  );
}
```
