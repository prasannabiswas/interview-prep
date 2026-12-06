---
id: react-native-config-plugins
title: Product wants the app to detect whether WhatsApp is installed, which needs changes to `AndroidManifest.xml` and `Info.plist`. Your project uses CNG, so there are no native folders. How do you make the change?
alsoAsked: What are Expo config plugins and how do you write one?
followUps:
  - q: What is a dangerous mod and when would you use one?
    a: >-
      `withDangerousMod` gives you the raw native project directory during prebuild so you can edit any file, such as a
      `Podfile` or a Gradle script, with string or regex changes. It is "dangerous" because there is no typed model and
      it can break when the template changes between SDKs. Use the typed mods (`withAndroidManifest`, `withInfoPlist`,
      `withAppBuildGradle`) first and keep dangerous mods small and idempotent.
  - q: How do you check what a plugin actually did without opening Xcode?
    a: >-
      Run `npx expo prebuild --platform android` (or `ios`) and read the generated `AndroidManifest.xml` or
      `Info.plist`, or use `npx expo config --type introspect` to print the config after mods are evaluated. Run
      prebuild twice and diff the output: a plugin that appends the same entry twice is not idempotent.
  - q: How do you add or remove an Android permission without a plugin?
    a: >-
      Use app config: `android.permissions` adds permissions and `android.blockedPermissions` strips ones that libraries
      merge in, which matters for Play Console declarations. On iOS, usage strings go in `ios.infoPlist`, or in the
      options of a library's own plugin, such as the camera permission text for `expo-camera`.
difficulty: medium
tags: [mobile, native, tooling]
order: 5
answer: >-
  I would write a config plugin. A config plugin is a function that takes the Expo config and returns it with "mods"
  attached, and those mods edit the native projects when `npx expo prebuild` generates them, locally or on EAS Build.
  For this case I'd use `withAndroidManifest` to add a `<queries>` entry, because Android 11+ hides other apps unless
  you declare them, and `withInfoPlist` to add `whatsapp` to `LSApplicationQueriesSchemes` so `canOpenURL` works on iOS.
  The plugin lives in the repo and is listed in `plugins` in `app.config.ts`, so every regenerated native project gets
  the change and an SDK upgrade does not lose it. Simple things like permissions, schemes and usage strings don't need a
  plugin at all; app config fields or a library's own plugin options cover them. Plugins only run at prebuild, so the
  change needs a new native build, not an OTA update.
---

### Definition

| Term | Meaning |
| --- | --- |
| Config plugin | `(config, props) => config`; composes mods onto the Expo config |
| Mod | A typed edit to one native file, run during prebuild (`withAndroidManifest`, `withInfoPlist`, `withEntitlementsPlist`, `withAppBuildGradle`) |
| Dangerous mod | `withDangerousMod`: raw file access for anything without a typed mod |
| Library plugin | Many packages ship one, e.g. `['expo-camera', { cameraPermission: '...' }]` |

### Example

```ts title="plugins/withAppQueries.ts"
import { type ConfigPlugin, withAndroidManifest, withInfoPlist } from 'expo/config-plugins';

const withAppQueries: ConfigPlugin<{ schemes: string[] }> = (config, { schemes }) => {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest as any;
    const declared = JSON.stringify(manifest.queries ?? []);
    const intents = schemes
      .filter((scheme) => !declared.includes(`"android:scheme":"${scheme}"`))
      .map((scheme) => ({
        action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
        data: [{ $: { 'android:scheme': scheme } }],
      }));
    if (intents.length) manifest.queries = [...(manifest.queries ?? []), { intent: intents }];
    return cfg;
  });

  config = withInfoPlist(config, (cfg) => {
    const existing: string[] = cfg.modResults.LSApplicationQueriesSchemes ?? [];
    cfg.modResults.LSApplicationQueriesSchemes = [...new Set([...existing, ...schemes])];
    return cfg;
  });

  return config;
};

export default withAppQueries;
```

```ts title="app.config.ts"
import 'tsx/cjs';
import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Shop',
  slug: 'shop',
  android: { package: 'com.example.shop', blockedPermissions: ['android.permission.RECORD_AUDIO'] },
  ios: { bundleIdentifier: 'com.example.shop' },
  plugins: [['./plugins/withAppQueries.ts', { schemes: ['whatsapp'] }]],
};

export default config;
```

The `tsx/cjs` import (with `tsx` as a dev dependency) lets Node load the TypeScript plugin file.

### Real-life scenario

A "Share on WhatsApp" button worked on the developer's Android 10 phone but was hidden on every Android 13 test device, because `canOpenURL` returned `false`. Android 11 package visibility hid WhatsApp without a `<queries>` declaration. The team added the plugin above, rebuilt with EAS, and shipped it in a store build. Their first attempt, an OTA update, could not work because the manifest is part of the binary.

### Pitfalls

- Forgetting that plugins run only at prebuild. Native changes need a new build, never an OTA update.
- Non-idempotent plugins that append duplicates on every `prebuild --no-clean`.
- Using `withDangerousMod` regexes when a typed mod exists; they break silently when the template changes.
- Writing a plugin for something app config already supports, such as `android.permissions`, `ios.infoPlist` or `scheme`.
