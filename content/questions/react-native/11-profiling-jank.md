---
id: react-native-profiling-jank
title: Users report that the order screen "feels laggy" on Android, but it's smooth in your development build. Walk me through how you'd find the cause.
alsoAsked: How do you profile and fix performance problems in a React Native app?
followUps:
  - q: Does the React Compiler mean you can delete every `useMemo`, `useCallback` and `memo`?
    a: >-
      Mostly, for new code: it memoises components and values at build time, and Expo SDK 54+ templates enable it
      (`experiments.reactCompiler`). It only optimises code that follows the Rules of React, and it skips components it
      can't prove safe, so mutation during render or reading refs in render still causes re-renders. Remove manual
      memoisation gradually, check the `Memo ✨` badge in the component inspector, and use `'use no memo'` to opt a
      component out if the compiler breaks it.
  - q: Why might a bug appear only in an Android release build?
    a: >-
      Release builds differ in several ways: R8 can strip or rename classes a native SDK loads by reflection, Hermes
      runs precompiled bytecode with no dev-mode warnings, `__DEV__` branches disappear, timing changes because
      everything is faster, and animations can behave differently once dev checks are gone. Reproduce with a local
      release build (`npx expo run:android --variant release`), read `adb logcat`, and fix R8 problems with keep rules
      through `expo-build-properties` `extraProguardRules`.
  - q: What is the `debugOptimized` build type for?
    a: >-
      Added in React Native 0.82 and backported to 0.81 / Expo SDK 54, it is an Android build type that compiles native
      code with optimisations but keeps JS debugging through React Native DevTools. Animations and re-renders run closer
      to release speed, so it is a good middle ground for profiling. Run it with `npx expo run:android --variant
      debugOptimized`.
difficulty: hard
tags: [mobile, performance, tooling, senior]
order: 11
answer: >-
  First I'd reproduce in a release build on a mid-range Android phone, because development mode makes the JS thread much
  slower and also hides release-only behaviour. Then I'd turn on the Perf Monitor to see which frame rate drops: a low
  JS frame rate means too much JavaScript (renders, parsing, logging), while a low UI frame rate means native work like
  overdraw, big images, heavy shadows or layout. For JS problems I'd use React Native DevTools: the Performance panel
  (since 0.83) shows JS execution, React tracks and network on one timeline, and the React Profiler shows which
  components re-render and why. For UI-thread problems I'd use Android Studio's profiler or Xcode Instruments. Typical
  fixes are cutting unnecessary re-renders (the React Compiler, enabled in Expo SDK 54+ templates, handles most
  memoisation), moving animations to Reanimated, sizing images, and virtualising lists. I'd re-measure after every
  change and always confirm in a release build before calling it fixed.
---

### Definition

| Symptom | Likely thread | Tool |
| --- | --- | --- |
| Taps respond late, JS fps low | JS thread | React Native DevTools Performance panel, React Profiler |
| Scrolling stutters, UI fps low | UI thread | Android Studio profiler, Xcode Instruments |
| Memory climbs until crash | JS heap or native | DevTools Memory panel (heap snapshots), Android Studio memory profiler |
| Slow cold start | Both | Startup trace, bundle size, synchronous work in root layout |
| Works in dev, broken in release | Build config | Local release build, `adb logcat`, R8 keep rules |

**React Native DevTools** became the default debugger in 0.76, replacing the old debugging flows (the Flipper integration was deprecated in 0.73 and Chrome remote JS debugging was removed in 0.79). Open it with `j` in the Metro terminal or from the Dev Menu. Version 0.83 added the Network and Performance panels and a desktop app.

### Example

```json title="app.json (excerpt)"
{
  "expo": {
    "experiments": { "reactCompiler": true },
    "plugins": [
      ["expo-build-properties", {
        "android": {
          "enableMinifyInReleaseBuilds": true,
          "extraProguardRules": "-keep class com.vendor.sdk.** { *; }"
        }
      }]
    ]
  }
}
```

```bash title="Terminal"
npx expo run:android --variant release          # reproduce release-only bugs locally
npx expo run:android --variant debugOptimized   # near-release speed, JS debugging still on
adb logcat '*:E' ReactNativeJS:V                # native errors plus JS logs
```

```tsx title="src/components/LegacyChart.tsx"
import { ChartView } from './ChartView';

export function LegacyChart({ points }: { points: number[] }) {
  'use no memo';
  // mutates a module-level cache during render, so it is opted out of the compiler
  return <ChartView points={points} />;
}
```

### Real-life scenario

An order-tracking screen was smooth in development builds but janky in release on Android. The Perf Monitor showed the UI thread dropping frames, not JS. The culprit was a large semi-transparent map overlay plus a `boxShadow` on every list card, which caused heavy overdraw. Separately, a bottom sheet entering inside a `Modal` sat 40 px too low only in release builds, which a debug build never showed. Both were caught only because QA had switched to testing release builds from internal distribution.

### Pitfalls

- Profiling in debug mode and "fixing" problems that don't exist in release.
- Leaving `console.log` in render paths and list items; strip logs in production builds.
- Adding `useMemo` everywhere instead of finding the one component that re-renders the whole tree.
- Enabling R8 without keep rules for native SDKs that use reflection, then shipping a release that crashes on launch.
- Measuring once. Always compare before and after on the same device and build type.
