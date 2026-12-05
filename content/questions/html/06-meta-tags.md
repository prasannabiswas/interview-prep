---
id: html-meta-tags
title: Which `<meta>` tags go into every page's `<head>`, and what does each one do?
alsoAsked: What is the purpose of meta tags?
followUps:
  - q: Why should `<meta charset>` be the first thing in the `<head>`?
    a: >-
      The browser needs the encoding before it can decode the rest of the document, so the spec requires the
      declaration within the first 1024 bytes. If it arrives late, or is missing and the server's `Content-Type`
      header does not set it, the browser may guess wrong and show garbled characters such as `â€™` in place of an
      apostrophe.
  - q: Is it fine to add `maximum-scale=1` or `user-scalable=no` to the viewport tag?
    a: >-
      Avoid it. Blocking pinch-zoom fails users with low vision and is flagged by accessibility audits such as
      Lighthouse. Teams often add it to stop iOS Safari zooming into focused inputs, but the real fix is giving form
      inputs a font size of at least 16px.
  - q: A shared link shows no title or image on WhatsApp or LinkedIn. What is missing?
    a: >-
      Open Graph tags such as `og:title`, `og:description`, `og:image` and `og:url`, plus `twitter:card` for X. The
      image needs an absolute URL the crawler can fetch without logging in, and the tags must be in the
      server-rendered HTML, because most link-preview crawlers do not run JavaScript. Platforms also cache previews,
      so use their debugger tools to refresh them.
difficulty: easy
tags: [seo, responsive]
order: 6
answer: >-
  Meta tags provide information about the page to browsers, search engines, and social platforms. They help with SEO,
  responsiveness, character encoding, and page previews.
---

### Definition

Meta tags provide metadata about the HTML page. Metadata is information about the page, not directly visible on the page.

They are placed inside the `<head>` tag.

### Example

```html
<head>
  <meta charset="UTF-8">
  <meta name="description" content="HTML interview questions and answers">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
```

### Real-life scenario

Search engines and browsers use meta tags to understand page description, character encoding, mobile responsiveness, and indexing behavior.

### Important meta tags

```html
<meta charset="UTF-8">
```

Defines character encoding.

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

Makes the page responsive on mobile.

```html
<meta name="description" content="Learn HTML interview questions">
```

Helps search engines understand the page.
