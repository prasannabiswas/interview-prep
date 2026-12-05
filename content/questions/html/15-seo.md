---
id: html-seo
title: Marketing says an important page is not showing up well in search. Which HTML-level fixes would you check?
alsoAsked: How do you improve page SEO with HTML?
followUps:
  - q: What problem does `rel="canonical"` solve?
    a: >-
      The same content often lives at several URLs, for example with tracking parameters, sort filters or a trailing
      slash. The canonical link tells search engines which URL is preferred, so ranking signals consolidate there
      instead of being split. It is a strong hint rather than a directive, so keep it consistent with your redirects
      and sitemap.
  - q: Does Google read content that is rendered by client-side JavaScript?
    a: >-
      Google can render JavaScript, but rendering can happen later than crawling, and many other crawlers and
      link-preview bots do not run it at all. Keep important content, titles, meta tags and links in the
      server-rendered HTML, which is one reason teams use SSR or static generation for public pages.
  - q: How do you tell search engines about the same page in several languages?
    a: >-
      Add a `<link rel="alternate" hreflang="...">` tag for every language or region version, for example
      `hreflang="en-IN"`, including one for the page itself and an `x-default` fallback. Every version must list all
      the others, or the annotations may be ignored. Also set the `lang` attribute on `<html>` so browsers and screen
      readers use the right language.
difficulty: medium
tags: [seo]
order: 15
answer: >-
  I improve SEO with HTML by using proper `title`, meta description, semantic tags, correct heading hierarchy, alt
  text for images, descriptive links, canonical URLs, and structured content. This helps search engines understand
  and rank the page better.
---

### Definition

SEO means Search Engine Optimization. HTML improves SEO by making page content understandable to search engines.

### Real-life scenario

If you write a blog or product page, search engines need to understand the title, description, headings, images, and structure.

### SEO improvements

#### 1. Use proper title

```html
<title>HTML Interview Questions for Frontend Developers</title>
```

#### 2. Use meta description

```html
<meta
  name="description"
  content="Learn important HTML interview questions with examples."
>
```

#### 3. Use semantic tags

```html
<main>
  <article>
    <h1>HTML Interview Questions</h1>
    <p>These questions are useful for frontend interviews.</p>
  </article>
</main>
```

#### 4. Use correct heading structure

```html
<h1>Main Page Title</h1>
<h2>Section Title</h2>
<h3>Subsection Title</h3>
```

Do not use headings only for font size.

#### 5. Add alt text to images

```html
<img
  src="html-guide.png"
  alt="HTML semantic structure example"
>
```

#### 6. Use descriptive links

Bad:

```html
<a href="/html-guide">Click here</a>
```

Good:

```html
<a href="/html-guide">Read the HTML interview guide</a>
```

#### 7. Use canonical URL

```html
<link rel="canonical" href="https://example.com/html-interview-questions">
```

#### 8. Use Open Graph tags for social sharing

```html
<meta property="og:title" content="HTML Interview Questions">
<meta property="og:description" content="Prepare for frontend interviews.">
<meta property="og:image" content="https://example.com/html.png">
```
