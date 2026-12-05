---
id: coding-user-search-component
title: Build a React + TypeScript component with a search box that filters a list of users by name as the user types.
alsoAsked: Build a small user search component in React with TypeScript
followUps:
  - q: Why derive `filteredUsers` during render instead of keeping it in `useState`?
    a: >-
      It is computed entirely from `users` and `search`, so storing it would duplicate state that can drift out of
      sync and need an extra `useEffect` to update. Deriving it keeps one source of truth. If filtering becomes slow,
      wrap it in `useMemo` with `search` as a dependency (plus `users` if they come from props).
  - q: What changes if the users come from an API instead of a constant?
    a: >-
      Fetch them with an effect or a data library such as TanStack Query, and render loading, error and empty states,
      plus a no-results message for a search that matches nobody. If the API does the searching, debounce the input
      and abort stale requests with `AbortController` so an older response cannot overwrite a newer one.
  - q: How would you make the component accessible?
    a: >-
      The input only has a placeholder, which is not a label, so add a visible `<label>` (or at least `aria-label`)
      and use `type="search"`. Announce the result count with an `aria-live="polite"` region so screen-reader users
      know the list changed, and show a clear message when nothing matches.
difficulty: medium
tags: [components, hooks, implementation]
order: 16
answer: >-
  Keep the search text in `useState` and make the input controlled with `value` and `onChange`. Derive
  `filteredUsers` during render with a case-insensitive `filter` instead of storing it in state, and give each list
  item a stable `key={user.id}`. Filtering is O(n) per render.
---

### Definition

This type of question is possible for a front-end role.

### Implementation

```tsx
import { useState } from "react";

type User = {
  id: number;
  name: string;
  email: string;
};

const users: User[] = [
  { id: 1, name: "Rahul Sharma", email: "rahul@example.com" },
  { id: 2, name: "Priya Mehta", email: "priya@example.com" },
  { id: 3, name: "Amit Verma", email: "amit@example.com" },
];

export default function UserSearch() {
  const [search, setSearch] = useState<string>("");

  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <input
        type="text"
        placeholder="Search user"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <ul>
        {filteredUsers.map((user) => (
          <li key={user.id}>
            {user.name} - {user.email}
          </li>
        ))}
      </ul>
    </div>
  );
}
```
