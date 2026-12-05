---
id: css-browser-compatibility
title: A layout looks right in Chrome but breaks in Safari. How do you approach cross-browser support?
alsoAsked: How do you handle browser compatibility?
followUps:
  - q: How do you use a new CSS feature while still supporting browsers that lack it?
    a: >-
      Write the fallback first and put the enhancement inside `@supports`, for example `@supports (container-type:
      inline-size)`, so browsers without support skip the block. Unknown properties and values are simply dropped by
      the parser, which is also why declaring the fallback value first and the modern one second works.
  - q: Why did adding `:has()` to a selector list break the whole rule in an older browser?
    a: >-
      If any selector in a comma-separated list is invalid or unsupported, the browser drops the entire rule,
      including the parts it understood. Put the new selector in its own rule, guard it with `@supports
      selector(:has(*))`, or wrap it in `:is()`, which uses a forgiving selector list.
  - q: How does a build tool know which prefixes or fallbacks to add?
    a: >-
      Autoprefixer and tools such as Lightning CSS read a `browserslist` config (in `package.json` or
      `.browserslistrc`) that lists your target browsers, then apply prefixes or transforms based on Can I Use data.
      Keep that list in line with your real analytics, because too broad a target ships unnecessary code and too
      narrow a one silently drops support.
difficulty: medium
tags: [browser, tooling]
order: 18
answer: >-
  I handle browser compatibility by using standard CSS, adding fallbacks, using Autoprefixer, checking browser
  support, avoiding unsupported features, and testing across browsers.
---

### Definition

Browser compatibility means making sure a website works properly across different browsers like Chrome, Firefox, Safari, and Edge.

### Practical ways

#### 1. Use standard CSS

Avoid experimental properties unless necessary.

#### 2. Use vendor prefixes when needed

```css
.box {
  -webkit-user-select: none;
  user-select: none;
}
```

#### 3. Use Autoprefixer

Modern build tools can automatically add prefixes.

#### 4. Check browser support

Use tools like Can I Use.

#### 5. Use fallbacks

```css
.container {
  display: block;
  display: grid;
}
```

Older browsers use `block`; newer browsers use `grid`.

#### 6. Test on multiple browsers

Do not test only in Chrome.

### Real-life scenario

A layout may look perfect in Chrome but break in Safari because of CSS support differences.
