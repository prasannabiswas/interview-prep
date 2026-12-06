| Topic | One-line answer |
| --- | --- |
| How RN renders | JS on Hermes builds a React tree, Yoga lays it out, the UI thread mounts real native views; a busy JS thread stalls taps, not native scrolling. |
| New Architecture | JSI (direct C++ calls), Fabric (C++ renderer, sync layout, concurrent React), Turbo Modules (lazy, typed), Codegen; default 0.76. |
| Legacy Architecture | Frozen in 0.80; removed as an option in RN 0.82 / Expo SDK 55; `newArchEnabled=false` is ignored. |
| Expo vs bare | React Native recommends a framework (Expo); "bare" just means owning native folders, Expo modules still work. |
| CNG and prebuild | Native folders generated from `app.config.ts` + plugins and gitignored; SDK 57 `expo prebuild` cleans by default (`--no-clean`). |
| Expo Go vs dev build | Expo Go has fixed native modules and only the latest SDK; any custom native code needs a dev build with `expo-dev-client`. |
| Config plugins | `(config) => config` with mods like `withAndroidManifest`/`withInfoPlist`; run at prebuild, so they need a new build. |
| Native modules | Default to a local Expo module (Swift/Kotlin DSL); Turbo Native Module + Codegen when you need C++; slow work async. |
| Expo Router basics | Files in `src/app` are routes: `_layout`, `(group)`, `[id]`, `+not-found`, `+native-intent`; `expo-router` version = SDK major. |
| Deep and universal links | `scheme` for custom links; `associatedDomains` + AASA (iOS) and `autoVerify` + `assetlinks.json` (Android) for https. |
| Auth flow | Hold splash, restore session, `Stack.Protected guard` (SDK 53+), refresh token in SecureStore, single-flight refresh on 401. |
| FlatList tuning | Stable `keyExtractor`, memoised rows, `getItemLayout` for fixed heights, tune `windowSize` (21), `initialNumToRender` (10). |
| FlashList v2 | Recycles rows, no size estimates, `getItemType` pools, New Architecture only; never keep item state in row `useState`. |
| Animations | Reanimated 4 (New Arch, `react-native-worklets`) shared values on the UI thread + `Gesture.Pan()`; `scheduleOnRN` back to React. |
| Profiling | Release build first; Perf Monitor JS vs UI fps; React Native DevTools Performance/Profiler (0.83+); native profilers for UI. |
| React Compiler and release bugs | Enabled in SDK 54+ templates, `'use no memo'` to opt out; R8, Hermes and `__DEV__` cause release-only bugs. |
| Styling and layout | `flexDirection: column`, `flexShrink: 0`, no cascade; `Platform.select`, `.ios.tsx`; safe-area-context insets. |
| Android edge-to-edge | Mandatory on Android 16 and in all apps from Expo SDK 54; `SafeAreaView` from RN deprecated in 0.81. |
| Data and offline | TanStack Query with `focusManager` (AppState) and `onlineManager` (expo-network); persisted, idempotent mutation queue. |
| Storage choice | SecureStore for secrets, MMKV for fast KV, `expo-sqlite` for structured data, AsyncStorage/kv-store for small values. |
| Push notifications | Channel first, contextual permission, `getExpoPushTokenAsync({ projectId })`, receipts prune `DeviceNotRegistered` tokens. |
| EAS Build | Profiles in `eas.json` (`development`, `preview`, `production`); `environment` picks EAS env vars; EAS manages signing. |
| `EXPO_PUBLIC_` variables | Inlined at build time via `process.env.EXPO_PUBLIC_X` only; public to users; gitignored `.env` never reaches EAS cloud builds. |
| EAS Update | Build gets an update only when platform, runtime version and channel match; applies on next launch by default. |
| OTA vs store build | OTA: JS and assets. Store build: native code, permissions, plugins, icon, splash, SDK upgrade; never bump `version` for an OTA under `appVersion`. |
| Upgrading | One SDK at a time: changelog, `expo@^N`, `npx expo install --fix`, `npx expo-doctor`, regenerate native, dev build then release build. |
| What changed 0.76 → 0.86 | New Arch default → only (0.82), React 19 → 19.2, Hermes V1 default (0.84), DevTools (0.76/0.83), edge-to-edge (0.81). |
| Testing | Jest + `jest-expo`, RNTL by role/label with `userEvent`, `jest.mock` native modules, Maestro flows on release builds. |
| Mobile security | Bundle is public; secrets on the server; SecureStore for tokens; validate deep links; R8/Hermes bytecode aren't protection. |
