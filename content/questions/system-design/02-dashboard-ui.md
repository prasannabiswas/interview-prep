---
id: system-design-dashboard-ui
title: Design the front end for an admin dashboard with KPI cards, charts, filters and a large table. How do you keep it fast and resilient?
alsoAsked: Design a dashboard UI
followUps:
  - q: One widget's API is slow or failing. How do you stop it from taking down the whole dashboard?
    a: >-
      Give each widget its own query with its own loading and error state, so tiles render independently instead of
      waiting on one big request. Wrap each widget in its own error boundary so a crash shows a retry card for that tile
      only. With a cache like React Query, the widget can keep showing its last good data while a refetch fails.
  - q: How would you keep filters in sync across widgets and make the view shareable?
    a: >-
      Put the filter state (date range, region, team) in the URL query string and treat it as the single source of truth
      that every widget's query key includes. Changing a filter then refetches only the affected widgets, the back
      button works, and users can bookmark or share the exact view. Debounce free-text filters so typing doesn't fire a
      request per keystroke.
  - q: The table needs to show 50,000 rows. What do you do?
    a: >-
      Don't ship them all to the browser. Use server-side pagination, sorting and filtering so the client only holds one
      page, and if the product really needs a long scrolling list, virtualize the rows (for example with TanStack
      Virtual) so only visible rows are in the DOM. A full export should be a backend job that produces a file, not a
      client-side loop.
difficulty: medium
tags: [components, architecture, performance]
order: 2
answer: >-
  I would design a dashboard using modular components like KPI cards, charts, filters, and tables. I would keep data
  fetching separate from UI, handle loading/error/empty states, support responsiveness, lazy-load heavy charts, and
  secure role-based sections.
---

### Problem meaning

A dashboard UI displays key data, charts, tables, filters, and actions in one place.

### Real-life scenario

An admin dashboard may show total users, sales, revenue, alerts, recent activity, and reports.

### Architecture approach

```text
Dashboard
│
├── Header
├── Sidebar
├── Filter Bar
├── KPI Cards
├── Charts
├── Data Table
├── Activity Feed
└── Error / Loading / Empty States
```

### Practical implementation structure

```text
src/
├── features/
│   └── dashboard/
│       ├── components/
│       │   ├── DashboardHeader.tsx
│       │   ├── StatsCard.tsx
│       │   ├── RevenueChart.tsx
│       │   └── RecentActivity.tsx
│       ├── hooks/
│       │   └── useDashboardData.ts
│       ├── services/
│       │   └── dashboardApi.ts
│       └── DashboardPage.tsx
```

### Example component

```tsx
type StatsCardProps = {
  title: string;
  value: string;
  change?: string;
};

function StatsCard({ title, value, change }: StatsCardProps) {
  return (
    <section className="stats-card">
      <p>{title}</p>
      <h2>{value}</h2>
      {change && <span>{change}</span>}
    </section>
  );
}
```

### Key concerns

- Responsive layout
- Role-based data visibility
- Skeleton loaders
- Error states
- Pagination for large tables
- Lazy loading charts
- Caching API data
- Accessibility for charts and tables
