---
id: performance-lighthouse
title: You run Lighthouse on a page before release. What does it check, and how do you use its suggestions?
alsoAsked: What is Lighthouse?
followUps:
  - q: Lighthouse scores 95, but real users say the page is slow. How can both be true?
    a: >-
      Lighthouse is lab data, a single load on a simulated throttled device from one location. Field data from CrUX or
      your own RUM reflects real devices, networks and interactions, and Core Web Vitals are judged at the 75th
      percentile of those users. A default Lighthouse run also cannot measure INP because nothing interacts with the
      page, so it reports Total Blocking Time as a proxy.
  - q: Why does the performance score change between runs of the same page?
    a: >-
      Network conditions, CPU load on the machine, browser extensions, A/B tests and third-party scripts all add
      variance. Run it in an incognito window or from the CLI and take the median of several runs. In CI, use Lighthouse
      CI with assertions on individual metrics rather than failing a build on one score.
  - q: How is the performance score calculated?
    a: >-
      It is a weighted blend of lab metrics, each scored against real-world data. In current versions Total Blocking
      Time, LCP and CLS carry most of the weight, and First Contentful Paint and Speed Index make up the rest. When the
      score jumps, look at which metric moved rather than at the number itself.
difficulty: easy
tags: [performance, tooling]
order: 2
answer: >-
  Lighthouse is a tool used to audit frontend quality. It gives reports for performance, accessibility, SEO, and best
  practices, and also suggests improvements like reducing unused JavaScript, optimizing images, and improving Core Web
  Vitals.
note: >-
  Lighthouse 12 (2024) removed the Progressive Web App category, so current reports cover Performance, Accessibility,
  Best Practices and SEO.
---

### Definition

Lighthouse is an open-source automated tool from Chrome that audits web pages for performance, accessibility, SEO, best practices, and more. It can be run in Chrome DevTools, from the command line, or through PageSpeed Insights.

### Real-life scenario

Before deploying a website, you can run Lighthouse to check whether the page is slow, inaccessible, missing SEO tags, or loading large JavaScript files.

### What Lighthouse checks

- Performance
- Accessibility
- Best Practices
- SEO
- Progressive Web App checks (older versions only; removed in Lighthouse 12)
