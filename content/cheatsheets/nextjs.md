| Topic | One-line answer |
| --- | --- |
| Next.js | Full-stack React framework: routing, SSR/SSG/ISR, route handlers, image optimization, Server Components. |
| React vs Next.js | React is a UI library; Next.js is a framework built on React. |
| CSR | Browser renders using JavaScript. |
| SSR | Server renders HTML per request. |
| SSG | HTML generated at build time. |
| ISR | Static page regenerated after a defined interval. |
| Hydration | React attaches interactivity to server-rendered HTML. |
| Hydration mismatch | Server and client HTML differ (Date, Math.random, window, invalid nesting). |
| File-based routing | Folders are route segments; `page.tsx` is the route's UI. |
| Dynamic routes | `app/products/[id]/page.tsx`; `params` is a Promise. |
| Route handlers | `app/api/*/route.ts`, the App Router version of API routes. |
| Proxy (middleware) | Runs before routes: auth redirects, rewrites, locales. `proxy.ts` since Next.js 16. |
| Server Components | Data fetching and static UI, no JS shipped. |
| Client Components | `"use client"`: state, effects, events, browser APIs. |
| Images | `next/image` with width/height, `preload` above the fold, `alt` text, `remotePatterns`. |

| Page in an ecommerce app | Best rendering |
| --- | --- |
| Home page | SSG |
| Product detail | SSG or ISR |
| User dashboard | SSR |
| Cart interaction | CSR |
| Admin table filters | CSR |
