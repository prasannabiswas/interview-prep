---
id: react-native-expo-go-vs-dev-builds
title: You added a maps library and the app now crashes in Expo Go with a "native module not found" error. What's going on, and how should the team develop from now on?
alsoAsked: What is the difference between Expo Go and a development build?
followUps:
  - q: Once you have a development build, when do you need to rebuild it?
    a: >-
      Only when the native layer changes: installing or upgrading a library with native code, changing native fields in
      app config or a config plugin (permissions, schemes, icons), or upgrading the Expo SDK. JavaScript and asset
      changes still hot-reload from Metro into the same build, so most days nobody rebuilds anything.
  - q: Is Expo Go still useful once a project has a development build?
    a: >-
      For quick prototypes, workshops and checking a pure-JS idea, yes. For the real app, no: Expo Go only supports the
      latest SDK, it lacks your native libraries, and push notifications on Android stopped working in it from SDK 53.
      Treat Expo Go as a playground, not as a target your app must keep running in.
  - q: How do you share a development build with QA or a designer?
    a: >-
      Build a profile with `developmentClient: true` and `distribution: "internal"` on EAS, and share the install link
      or QR code. On iOS each device must be registered for ad hoc distribution. Testers then open the build and connect
      to a dev server, or load an EAS Update published to a branch, from the dev launcher.
difficulty: easy
tags: [mobile, tooling, native]
order: 4
answer: >-
  Expo Go is a prebuilt app from the stores with a fixed set of native modules compiled in. Your JavaScript runs inside
  it, so any library that ships its own native code, such as a maps SDK, a payments SDK or a custom Expo module, is
  simply not in the binary, and calling it crashes. The fix is a development build: your own app compiled with
  `expo-dev-client`, containing exactly the native libraries and config your project declares. It behaves like Expo Go
  for day-to-day work, with fast refresh from Metro and a launcher for switching servers or loading updates, but it is
  really your app. Expo Go also only supports the latest SDK and drops features over time, so I would move the team to
  development builds, build them once on EAS or locally with `npx expo run:ios`, and rebuild only when native code or
  native config changes.
---

### Definition

| | Expo Go | Development build |
| --- | --- | --- |
| What it is | Expo's app from the stores | Your app, built with `expo-dev-client` |
| Native modules | Only those bundled in Expo Go | Whatever your `package.json` and plugins add |
| App config (icon, scheme, permissions) | Ignored; Expo Go's own | Yours |
| SDK support | Latest SDK only | The SDK you built with |
| Push notifications | Not supported on Android since SDK 53 | Supported |
| Rebuild needed | Never | When native code or native config changes |

Expo Go for SDK 56 was not published to the stores; Android users installed it through Expo CLI and iOS users through TestFlight or `eas go`. That is another reason production teams use development builds.

### Example

```bash title="Terminal"
npx expo install expo-dev-client
npx expo run:ios                 # local build into the simulator
eas build --profile development --platform android
npx expo start                   # dev server; open it from the dev build
```

```json title="eas.json"
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    }
  }
}
```

### Real-life scenario

A delivery app added a native maps library for live tracking. The screen crashed in Expo Go with a missing native module error, and a developer spent an afternoon trying different library versions. The real fix took ten minutes: install `expo-dev-client`, run `eas build --profile development`, and share the build with the team. Later, when the team added a barcode scanner, they knew to rebuild the development build instead of debugging Expo Go.

### Pitfalls

- Trying to "fix" a native library so it works in Expo Go. If it has native code, it needs a development build.
- Forgetting to rebuild after adding a native library or changing a permission, then chasing a JS bug that isn't there.
- Testing push notifications, deep links with your own scheme, or app icons in Expo Go. They reflect Expo Go's config, not yours.
- Treating a development build as a release build. It is a debug build; check performance and release-only bugs in a release build.
