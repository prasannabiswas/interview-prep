---
id: nextjs-file-based-routing
title: How does the folder structure in the `app` directory turn into URLs, and what makes a folder an actual route?
alsoAsked: Explain file-based routing
followUps:
  - q: How do you share a layout between routes without adding a segment to the URL?
    a: >-
      Use a route group: a folder in parentheses, such as `(marketing)`, organises routes and can have its own
      `layout.tsx` without appearing in the URL. Folders starting with an underscore, such as `_components`, are private
      and never become routes.
  - q: What other special files can live in a route folder?
    a: >-
      `layout.tsx` for UI that persists across navigation, `loading.tsx` for a Suspense fallback, `error.tsx` for an
      error boundary (it must be a Client Component), `not-found.tsx`, and `route.ts` for an API endpoint. A folder
      cannot have both `page.tsx` and `route.ts`.
  - q: What is the difference between `layout.tsx` and `template.tsx`?
    a: >-
      A layout stays mounted while you navigate between its child routes, so its state and effects persist. A template
      gets a new instance on every navigation, so state resets and effects run again, which suits enter animations or
      per-page logging.
difficulty: easy
tags: [routing]
order: 8
answer: >-
  Next.js uses file-based routing. In App Router, every folder can represent a route segment, and `page.tsx` defines
  the UI for that route.
---

### Definition

File-based routing means routes are created based on the folder and file structure.

In the App Router, `page.tsx` creates a route. The App Router documentation covers layouts, navigation, server components, and file-based routing patterns.

### Real-life scenario

Instead of manually writing routes like React Router, you create files and folders. The folder structure becomes your URL structure.

### Example

```text
app/
  page.tsx              → /
  about/
    page.tsx            → /about
  contact/
    page.tsx            → /contact
```

```tsx title="app/contact/page.tsx"
export default function ContactPage() {
  return <h1>Contact Us</h1>;
}
```
