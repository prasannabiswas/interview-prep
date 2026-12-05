---
id: system-design-browser-compatibility
title: A feature works in Chrome but breaks in Safari after release. How do you handle browser compatibility so it doesn't happen again?
alsoAsked: How would you handle browser compatibility?
followUps:
  - q: Does Babel make new JavaScript APIs work in older browsers?
    a: >-
      Not on its own. Babel and TypeScript transform syntax such as optional chaining, but missing runtime APIs like
      `Array.prototype.at` need polyfills, for example core-js through `@babel/preset-env` with `useBuiltIns: 'usage'`.
      CSS features can't be polyfilled that way and need `@supports` fallbacks.
  - q: How do you decide which browsers to support?
    a: >-
      Start from your own analytics and any contractual requirements, since enterprise clients sometimes mandate
      specific browsers. Encode the result as one Browserslist query so Babel, Autoprefixer and other tools share the
      same targets. Baseline labels on MDN are a quick way to check whether a feature works across current major
      browsers.
  - q: How do you test Safari if most of the team develops on Windows or Linux?
    a: >-
      Run Playwright tests against its WebKit build in CI, which catches many Safari rendering and API differences
      cheaply. WebKit in Playwright isn't identical to shipping Safari, so check key flows on real Safari and iOS
      devices through a cloud device lab like BrowserStack before release.
difficulty: medium
tags: [tooling, styling]
order: 15
answer: >-
  I would first define the supported browser matrix. Then I would use Babel, TypeScript, Browserslist, Autoprefixer,
  feature detection, fallbacks, and cross-browser testing. I would also monitor production errors by browser to catch
  real-world compatibility issues.
---

### Problem meaning

Browser compatibility means ensuring the frontend works properly across different browsers, devices, and screen sizes.

### Real-life scenario

A feature works in Chrome but breaks in Safari because Safari handles a CSS or JavaScript feature differently.

### Strategy

- Define supported browsers
- Use transpilation
- Use polyfills when needed
- Use Autoprefixer
- Avoid experimental APIs
- Use feature detection
- Test on real browsers
- Use fallbacks
- Monitor production errors by browser

### Build tools

- Babel
- TypeScript
- PostCSS
- Autoprefixer
- Browserslist
- Polyfills

### Example Browserslist

```json
{
  "browserslist": [
    "last 2 Chrome versions",
    "last 2 Firefox versions",
    "last 2 Safari versions",
    "last 2 Edge versions"
  ]
}
```

### CSS fallback example

```css
.layout {
  display: block;
}

@supports (display: grid) {
  .layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}
```

### JavaScript feature detection

```ts
if ("IntersectionObserver" in window) {
  // Use IntersectionObserver
} else {
  // Use fallback
}
```
