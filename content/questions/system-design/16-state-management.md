---
id: system-design-state-management
title: In a large React app, how do you decide which state goes in a global store, a server cache like React Query, or local component state?
alsoAsked: How would you design state management for large applications?
followUps:
  - q: Why not keep API data in Redux like many older apps do?
    a: >-
      Server data needs caching, request de-duplication, background refetching, stale times and invalidation after
      mutations, which you would otherwise hand-write in reducers and thunks. React Query or RTK Query handle all of
      that, leaving the global store with the small amount of genuinely client-side state.
  - q: When is React Context enough, and when does it hurt?
    a: >-
      Context is fine for values that change rarely, like theme, locale or the signed-in user. Every consumer re-renders
      when the provider value changes, so putting fast-changing state in one big context causes wide re-renders.
      Splitting contexts, or moving that state to a store with selectors like Zustand or Redux, fixes it.
  - q: Where would you keep a table's filters, sort order and current page?
    a: >-
      In the URL query params. They survive a refresh, the back button works, the view can be shared by link, and the
      data query can key off them directly. Local state is still right for transient UI, like whether a dropdown is
      open.
difficulty: hard
tags: [state, architecture, senior]
order: 16
answer: >-
  For large apps, I separate state based on ownership. Server data should be cached with React Query or RTK Query.
  Global UI/auth state can use Redux or Zustand. Local UI state stays inside components. This avoids unnecessary
  complexity.
---

### Approach

Separate state by type:

| State type | Where it lives |
| --- | --- |
| Server state | React Query / RTK Query / SWR |
| Global UI state | Redux / Zustand / Context |
| Local component state | `useState` / `useReducer` |
| Form state | React Hook Form / Formik |
| URL state | Query params |
