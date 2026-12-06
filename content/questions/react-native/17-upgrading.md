---
id: react-native-upgrading
title: Your app is two Expo SDKs behind and the team is nervous about upgrading. How would you plan and run the upgrade?
alsoAsked: How do you upgrade React Native and the Expo SDK safely?
followUps:
  - q: Why upgrade one SDK at a time instead of jumping straight to the latest?
    a: >-
      Each SDK's changelog and codemods assume you are coming from the previous one, and when something breaks you want
      to know which release broke it. Jumping two SDKs at once stacks two sets of breaking changes, such as the SDK 54
      to 55 removal of the Legacy Architecture and the SDK 55 to 56 Expo Router move away from React Navigation, into
      one bisect-proof diff. Each intermediate step can be a short-lived branch; you don't have to release it.
  - q: What do `npx expo install --fix` and `npx expo-doctor` each do?
    a: >-
      `npx expo install --fix` rewrites your dependencies to the versions that the installed SDK was tested with,
      including React, React Native and every Expo package. `npx expo-doctor` checks the project for known problems:
      mismatched or duplicate native dependencies, incompatible config, packages not in the React Native Directory or
      not supporting the New Architecture. Run `--fix` first, then the doctor, and treat its warnings as the to-do list.
  - q: Does the upgrade change anything about OTA updates?
    a: >-
      Yes. A new SDK is a native change, so it needs a new store build and a new runtime version, and you can't OTA the
      upgraded JS to old builds. Keep the old SDK's release branch around for urgent OTA fixes to the build that is in
      users' hands until most of them have updated from the store.
  - q: How often do new SDKs come out, and how long are they supported?
    a: >-
      Expo has shipped three SDK releases a year, and SDK releases have a lifetime of about one year. React Native ships
      about six releases a year, so an SDK usually picks up every second React Native version. The SDK 57 notes describe
      a possible move toward non-breaking upgrades in between bigger releases, matching React Native's aim of releases
      with no user-facing breaking changes.
difficulty: medium
tags: [mobile, upgrades, tooling]
order: 17
answer: >-
  I'd upgrade one SDK at a time, each on its own branch. First I'd read the SDK changelog and the React Native release
  notes it pulls in, list the breaking changes that affect us, and check that our native libraries support the target
  version, because from React Native 0.82 on everything must support the New Architecture. Then I'd install the new
  `expo` package, run `npx expo install --fix` to align every Expo and React Native dependency, and run `npx
  expo-doctor` until it is clean, applying any codemods the changelog lists. With CNG I'd delete and regenerate the
  native folders; with committed native folders I'd apply the native upgrade-helper diff by hand. I'd build a fresh
  development build to catch native compile and runtime errors, then a release build, because some problems only show up
  there, and test push, deep links, payments, maps and the camera. The upgrade ships as a store build with a new runtime
  version, and I'd keep the previous release branch for OTA hotfixes until users have moved over.
---

### Definition

| Step | Command or source |
| --- | --- |
| Read what changed | Expo SDK changelog ("Upgrading your app" section), React Native release blog |
| Install the SDK | `npm install expo@^57.0.0` (or `npx expo install expo@^57.0.0`) |
| Align dependencies | `npx expo install --fix` |
| Health check | `npx expo-doctor` |
| Regenerate native projects | Delete `ios/` and `android/`, or `npx expo prebuild` (clean by default in SDK 57) |
| Own native folders | Native project upgrade helper diff; `npx pod-install` |
| Verify | New development build, then a release build on real devices |

### Example

```bash title="Terminal"
git switch -c chore/sdk-57
npm install expo@^57.0.0
npx expo install --fix
npx expo-doctor
npx expo prebuild                          # regenerates ios/ and android/ (SDK 57 cleans by default)
eas build --profile development --platform all
eas build --profile preview --platform android
```

```bash title="Codemod from the SDK 56 changelog"
npx expo-codemod sdk-56-expo-router-react-navigation-replace src
```

### Real-life scenario

A team moved from SDK 55 to 56 and only ran `npm install expo@^56`. The app built, but several screens crashed because they imported hooks straight from `@react-navigation/native`, which Expo Router v56 no longer depends on, and `npx expo-doctor` flagged two packages pinned to SDK 55 versions. Running `npx expo install --fix`, the router codemod and a fresh development build cleared it in an afternoon. The release build then surfaced one more issue, a Hermes V1 memory regression with Reanimated that Expo fixed in SDK 57 (`expo@57.0.9`), which convinced them to go straight on to SDK 57 before releasing.

### Pitfalls

- Upgrading `expo` without `npx expo install --fix`, leaving mismatched native packages.
- Skipping the changelog and finding breaking changes in production.
- Testing only in a development build; release-only crashes are common after native upgrades.
- Trying to ship an SDK upgrade as an OTA update.
- Upgrading several abandoned native libraries at the same time as the SDK, so you can't tell which change broke what.
