---
id: react-native-what-changed-076-086
title: You last worked on React Native in late 2024 (RN 0.76, Expo SDK 52). It's now the end of 2026 and you're joining an SDK 57 codebase. What has changed that you need to know?
alsoAsked: What changed in React Native from 0.76 to 0.86 and in Expo from SDK 52 to 57?
followUps:
  - q: Which of these changes most often breaks an old codebase?
    a: >-
      The Legacy Architecture removal (0.82, SDK 55), because any native library that never migrated stops working; Expo
      Router v56 dropping React Navigation, because direct `@react-navigation/*` imports break; the expo-file-system API
      switch in SDK 54, because old function calls now come from `expo-file-system/legacy`; and Android edge-to-edge,
      because screens that relied on the system bars for padding now draw under them.
  - q: What is the deal with "no user-facing breaking changes" releases?
    a: >-
      React Native 0.83 was the first release with no user-facing breaking changes, and 0.86 was another: if you are on
      the previous version you should be able to upgrade without changing app code. The SDK 57 notes describe a possible
      Expo move toward simple non-breaking upgrades in between more significant releases. Native libraries and build
      tooling can still need updates, so you still test.
  - q: Is SDK 57 still the newest?
    a: >-
      No. By December 2026, React Native 0.87 (August) and 0.88 (October) were out, and Expo SDK 58 (October 15, 2026)
      ships React Native 0.88 with iOS 27 support. SDK 57 is still within Expo's roughly one-year support window, but
      the next upgrade should be planned, especially because apps built with the iOS 27 SDK must use the scene-based
      life cycle, which SDK 57 only offers as an opt-in.
difficulty: hard
tags: [mobile, upgrades, architecture]
order: 18
answer: >-
  The biggest change is that the New Architecture went from default to mandatory: it was the default in RN 0.76 and SDK
  52, and from RN 0.82 and SDK 55 the Legacy Architecture is gone, so every native library must support it. React moved
  from 18 to 19 in 0.78, then 19.1 and 19.2, which brings Actions, `use`, `<Activity>` and `useEffectEvent`, and Expo
  templates have enabled the React Compiler since SDK 54. Hermes V1 became the default engine in RN 0.84 and SDK 56, and
  React Native DevTools replaced the old debugging paths: remote JS debugging was removed in 0.79, and 0.83 added
  network inspection and performance tracing. Android is now edge-to-edge with no opt-out from RN 0.81 and SDK 54, so
  safe-area insets matter everywhere. On the Expo side, packages share the SDK's major version since SDK 55, Expo Router
  v56 no longer depends on React Navigation, expo-file-system has a new `File`/`Directory` API, and `prebuild` cleans
  native folders by default in SDK 57. Since 0.83, React Native also aims for upgrades with no user-facing breaking
  changes, and 0.86 to SDK 57 was one of them.
---

### Definition

**React Native**

| Version | Released | What matters |
| --- | --- | --- |
| 0.76 | Oct 2024 | New Architecture on by default; React Native DevTools is the default debugger; `boxShadow` and `filter`; min iOS 15.1, Android 7 |
| 0.77 | Jan 2025 | `display: contents`, `boxSizing`, `mixBlendMode`, outlines; Swift iOS template; Metro log forwarding removed; 16 KB page size support |
| 0.78 | Feb 2025 | React 19; simpler React Compiler setup; Android XML drawables in `Image` |
| 0.79 | Apr 2025 | Faster Metro start; `package.json` `exports` on by default; remote JS debugging removed; JSC moving to a community package |
| 0.80 | Jun 2025 | React 19.1; Legacy Architecture frozen; deep imports deprecated; opt-in strict TypeScript API |
| 0.81 | Aug 2025 | Targets Android 16 (API 36), edge-to-edge without opt-out there; `SafeAreaView` deprecated; built-in JSC removed; Node 20.19.4+ |
| 0.82 | Oct 2025 | New Architecture only; experimental Hermes V1; React 19.1.1; DOM-like node APIs on refs; Android `debugOptimized` build |
| 0.83 | Dec 2025 | React 19.2 (`<Activity>`, `useEffectEvent`); DevTools Network and Performance panels, desktop app; first release with no user-facing breaking changes |
| 0.84 | Feb 2026 | Hermes V1 default; precompiled iOS binaries default; Legacy Architecture code dropped from iOS builds; React 19.2.3; Node 22.11+ |
| 0.85 | Apr 2026 | New shared animation backend for Animated and Reanimated (experimental); Jest preset moved to `@react-native/jest-preset`; `StyleSheet.absoluteFillObject` removed |
| 0.86 | Jun 2026 | Android 15+ edge-to-edge fixes (`KeyboardAvoidingView`, `measureInWindow`, `StatusBar` in `Modal`); no user-facing breaking changes; repos moved to the `react` GitHub org |

**Expo SDK**

| SDK | Released | RN / React | What matters |
| --- | --- | --- | --- |
| 52 | Nov 12, 2024 | 0.76 / 18 | New Architecture default for new projects; Expo Go New Architecture only; React Native DevTools; min iOS 15.1 |
| 53 | Apr 30, 2025 | 0.79 / 19 | New Architecture default for all projects; edge-to-edge default in new Android projects; Expo Router v5 with `Stack.Protected`; `expo-audio` stable; push removed from Expo Go on Android |
| 54 | Sep 10, 2025 | 0.81 / 19.1 | Last SDK with the Legacy Architecture; edge-to-edge in all Android apps; React Compiler in the template; new `expo-file-system` API (old one at `/legacy`); Reanimated 4; precompiled iOS frameworks; Expo Router v6 |
| 55 | Feb 25, 2026 | 0.83 / 19.2 | New Architecture only (`newArchEnabled` removed); packages share the SDK major (`expo-router@55`); template in `src/app` with native tabs; `eas update` needs `--environment`; `expo-av` removed from Expo Go |
| 56 | May 21, 2026 | 0.85 / 19.2 | Hermes V1 default; Expo Router v56 drops React Navigation (codemod); `expo/fetch` is the global `fetch`; Hermes bytecode diffing for updates on by default; min iOS 16.4, Xcode 26.4 |
| 57 | Jun 30, 2026 | 0.86 / 19.2 | Small release; `expo prebuild` cleans native folders by default (`--no-clean` to opt out); Reanimated 4.5, worklets 0.10; Hermes V1 memory fix in `expo@57.0.9`; opt-in iOS scene support |

### Example

```ts title="Before and after: file system (SDK 54+)"
// Old API, now only from the legacy entry point
import * as FileSystem from 'expo-file-system/legacy';
const text = await FileSystem.readAsStringAsync(FileSystem.documentDirectory + 'notes.txt');

// New API
import { File, Paths } from 'expo-file-system';
const notes = new File(Paths.document, 'notes.txt');
const latest = await notes.text();
```

```js title="Before and after: Jest preset (RN 0.85+)"
module.exports = {
  preset: '@react-native/jest-preset', // was: 'react-native'
};
```

```json title="Before and after: app.json (SDK 55+)"
{
  "expo": {
    "newArchEnabled": true,
    "android": { "edgeToEdgeEnabled": true }
  }
}
```

Both keys above are gone: the New Architecture and Android edge-to-edge are no longer optional, so delete them.

### Real-life scenario

A developer returning after two years opened an SDK 57 project and tried to add a screen-level padding hack for the Android status bar, then a `@react-navigation/native` import for `useFocusEffect`, then `FileSystem.readAsStringAsync` from the main entry point. All three were outdated: edge-to-edge means insets from `react-native-safe-area-context`, `useFocusEffect` comes from `expo-router`, and file access uses `File` and `Paths`. Reading the SDK 54 to 57 changelogs in order took an hour and saved days of fighting the framework.

### Pitfalls

- Following tutorials from 2024 that use the Legacy Architecture, Flipper, remote Chrome debugging or `expo-av`.
- Assuming `newArchEnabled: false` still works as an escape hatch.
- Importing from `@react-navigation/*` directly in an Expo Router v56+ app.
- Copying package versions from a blog post instead of letting `npx expo install` choose them.
- Forgetting that newer versions exist; check the release overview and support window before planning work.
