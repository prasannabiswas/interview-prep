---
id: system-design-internationalization
title: Your dashboard has to launch in Hindi, Arabic and Japanese. What would you change in the front end to support that?
alsoAsked: How would you handle internationalization?
followUps:
  - q: Why isn't a simple singular-or-plural check enough once you translate?
    a: >-
      Plural rules differ by language. English has two forms, Arabic has six (zero, one, two, few, many, other) and
      Japanese doesn't inflect at all. Use ICU MessageFormat, such as `{count, plural, one {# item} other {# items}}`,
      through a library like `react-intl`, which picks the right form using `Intl.PluralRules`.
  - q: What changes for right-to-left languages beyond setting the `dir` attribute?
    a: >-
      Use CSS logical properties like `margin-inline-start` and `padding-inline-end` instead of left and right so
      layouts flip automatically. Mirror directional icons such as back arrows, but not logos or media play buttons.
      Test mixed content, like English product names or numbers inside Arabic text, where bidirectional text can
      reorder.
  - q: How do you avoid shipping every language to every user?
    a: >-
      Split translations per locale (and per namespace or route) and load only the active one with a dynamic `import()`
      or a fetch, keeping the default locale as the fallback. With SSR, resolve the locale on the server from the URL
      (`/hi/dashboard`) or a cookie, so the first HTML is already translated and each language gets its own crawlable
      URL.
difficulty: medium
tags: [architecture]
order: 11
answer: >-
  I would handle i18n by storing text in translation files, avoiding hardcoded strings, using locale-based formatting
  for dates and currency, supporting fallback language, lazy-loading translation files, and designing layouts that can
  handle longer text and RTL languages.
---

### Problem meaning

Internationalization, or i18n, means designing the app so it can support multiple languages and regions.

### Real-life scenario

A dashboard may need to support English, Hindi, Spanish, and Japanese.

### Architecture approach

```text
i18n System
│
├── Translation Files
├── Locale Detection
├── Language Switcher
├── Date/Time Formatting
├── Number/Currency Formatting
├── RTL Support
└── Fallback Language
```

### Translation file

```ts
const en = {
  dashboard: {
    title: "Dashboard",
    welcome: "Welcome, {{name}}",
  },
};

const hi = {
  dashboard: {
    title: "डैशबोर्ड",
    welcome: "स्वागत है, {{name}}",
  },
};
```

### Component usage

```tsx
function DashboardTitle() {
  return <h1>{t("dashboard.title")}</h1>;
}
```

### Important concerns

- Do not hardcode text
- Support pluralization
- Support date formatting
- Support currency formatting
- Handle right-to-left languages
- Lazy load language files
- Fallback missing translations

### Example date formatting

```ts
const formattedDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
}).format(new Date());
```
