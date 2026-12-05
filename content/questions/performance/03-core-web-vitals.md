---
id: performance-core-web-vitals
title: Which metrics make up the Core Web Vitals today, and what user problem does each one catch?
alsoAsked: What are Core Web Vitals?
followUps:
  - q: What are the "good" thresholds, and how are they assessed?
    a: >-
      LCP should be 2.5 seconds or less, INP 200 ms or less, and CLS 0.1 or less. Google assesses each at the 75th
      percentile of real page loads, separately for mobile and desktop, so a page passes only when at least 75% of
      visits meet the threshold.
  - q: Where do you get Core Web Vitals data for your own site?
    a: >-
      Field data comes from the Chrome UX Report, which PageSpeed Insights and Search Console show, or from your own RUM
      using the `web-vitals` library to send metrics to analytics. Lab tools like Lighthouse and the DevTools
      Performance panel help reproduce and debug issues, but the pass or fail verdict comes from field data.
  - q: Are TTFB and FCP Core Web Vitals?
    a: >-
      No. They are diagnostic metrics that often explain a poor LCP, but the Core Web Vitals are only LCP, INP and CLS.
      A slow TTFB delays everything after it, so you fix it to improve LCP rather than as a goal of its own.
difficulty: easy
tags: [performance, monitoring]
order: 3
answer: >-
  Core Web Vitals are performance metrics that measure user experience. LCP measures how fast main content loads, INP
  measures how quickly the page responds to interactions, and CLS measures unexpected layout shifts.
---

### Definition

Core Web Vitals are Google’s main user-experience metrics for measuring page loading speed, responsiveness, and visual stability. The current Core Web Vitals are **LCP**, **INP**, and **CLS**.

### Real-life scenario

A page may “load” technically, but users may still feel it is bad if:

- Main content appears late
- Button click responds slowly
- Layout jumps while reading

Core Web Vitals measure these real user problems.

### Current metrics

| Metric | Measures |
| --- | --- |
| LCP | Loading performance |
| INP | Interaction responsiveness |
| CLS | Visual stability |
