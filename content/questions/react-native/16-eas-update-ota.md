---
id: react-native-eas-update-ota
title: You published an OTA fix with EAS Update, the dashboard shows it, but none of your installed users ever got it. What do you check, and how do you prevent it next time?
alsoAsked: How does EAS Update work, and what can and can't be shipped over the air?
followUps:
  - q: Should you use the `appVersion` or the `fingerprint` runtime policy?
    a: >-
      `appVersion` is predictable: the runtime version equals `version`, so builds and updates line up with releases,
      but you must remember to bump `version` for every native change and never bump it for an OTA. `fingerprint` hashes
      the native project, so it changes automatically when native code or native config changes and is safer against "JS
      calls a native module the build doesn't have". The cost is more frequent builds, since small config changes can
      change the hash; SDK 58 made its default preset ignore things like version bumps in app config.
  - q: How do you roll back a bad update?
    a: >-
      Run `eas update:rollback` and choose either a previous update to republish or the update embedded in the build.
      Clients pick it up on their next check, and any new publish overrides the rollback. To limit the damage in the
      first place, publish risky changes with `eas update --rollout-percentage=10`, watch crash rates, then raise the
      percentage with `eas update:edit`.
  - q: When does a user actually see the update?
    a: >-
      By default `expo-updates` checks on every launch (`checkAutomatically: ON_LOAD`), and with
      `fallbackToCacheTimeout` at its default of 0 the app starts with what it already has and the downloaded update
      runs on the next launch. For urgent fixes you can call `Updates.checkForUpdateAsync()`, `fetchUpdateAsync()` and
      `reloadAsync()` at a safe moment, such as on a "Restart to update" prompt, not in the middle of a payment.
  - q: Which changes are you not allowed to ship OTA even if they're technically just JavaScript?
    a: >-
      Store rules still apply. Fixing bugs, copy, styling and layout is the normal use; changing what the app is for or
      adding significant new features that would need review should go through the store. Expo's FAQ puts it plainly:
      follow the rules of the platforms and stores you build for.
difficulty: hard
tags: [mobile, release, upgrades, senior]
order: 16
answer: >-
  An installed build only accepts an update whose platform, runtime version and channel match, so I'd check those first.
  The classic cause is the `appVersion` runtime policy: the runtime version equals `version` in app config, so bumping
  `version` from 1.4.0 to 1.4.1 for an OTA publishes the update under runtime 1.4.1, and every installed build, which is
  runtime 1.4.0, ignores it. The fix is to republish without the bump, and the rule is: OTA fixes don't change
  `version`, store builds do. Next I'd check that the build's channel (baked in from `eas.json`) points at the branch I
  published to, and that I published with the right `--environment`. Then I'd remember the delivery model: by default
  the app checks on launch and runs the new bundle on the following launch, so users who haven't restarted twice haven't
  seen it. And OTA only replaces JavaScript and assets; native modules, permissions, config plugins, icons, splash
  screens and SDK upgrades always need a store build with a new runtime version.
---

### Definition

| Concept | Meaning |
| --- | --- |
| Update | A JS bundle plus assets for one platform and one runtime version |
| Runtime version | Label for the native layer; build and update must match exactly |
| Channel | Set per build profile in `eas.json` and baked into the binary |
| Branch | Server-side list of updates; a channel points at a branch (same name by default) |
| Rollback | `eas update:rollback` to a previous update or the embedded one |
| Rollout | `--rollout-percentage` per update, or `eas channel:rollout` per branch |

| `runtimeVersion.policy` | Runtime version is | Risk |
| --- | --- | --- |
| `appVersion` | `version` (e.g. `1.4.0`) | Bumping `version` for an OTA orphans it; forgetting to bump after a native change crashes old builds |
| `nativeVersion` | `version` + build number, e.g. `1.4.0(42)` | Every new build is a new runtime |
| `fingerprint` | Hash of the native project | More builds; safest against native mismatches |

| Ship OTA | Needs a store build |
| --- | --- |
| JS bug fixes, copy, translations | New or upgraded native library |
| Styling and layout | Permissions, entitlements, config plugin changes |
| Images, fonts bundled as assets | App icon, splash screen |
| Feature flags read from the server | Expo SDK or React Native upgrade |

Since SDK 56, Hermes bytecode diffing is on by default, so devices download a diff instead of the full bundle.

### Example

```json title="app.json (excerpt)"
{
  "expo": {
    "version": "1.4.0",
    "runtimeVersion": { "policy": "appVersion" },
    "updates": { "url": "https://u.expo.dev/your-project-id" }
  }
}
```

```bash title="Terminal"
# OTA fix: version stays 1.4.0, so runtime 1.4.0 builds receive it
eas update --channel production --environment production --message "Fix totals rounding"

# Risky change: start small
eas update --channel production --environment production --message "New checkout copy" --rollout-percentage=10

# Undo
eas update:rollback
```

```tsx title="src/hooks/use-urgent-update.ts"
import { useEffect } from 'react';
import { Alert } from 'react-native';
import * as Updates from 'expo-updates';

export function useUrgentUpdate() {
  useEffect(() => {
    if (__DEV__) return;
    (async () => {
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) return;
      await Updates.fetchUpdateAsync();
      Alert.alert('Update ready', 'Restart now to get the latest fixes?', [
        { text: 'Later' },
        { text: 'Restart', onPress: () => Updates.reloadAsync() },
      ]);
    })().catch(() => {});
  }, []);
}
```

### Real-life scenario

A team fixed a crash in the checkout total and, out of habit, bumped `version` from 1.11.0 to 1.11.1 before running `eas update`. The update appeared on the dashboard under runtime 1.11.1, but every phone in the field ran a 1.11.0 build, so nobody received it and the crash continued for a day. They republished the same commit with `version` back at 1.11.0, and the fix reached users on their next launches. Afterwards they wrote the rule into the team's release checklist: OTA never bumps `version`; store builds bump it once per release branch.

### Pitfalls

- Bumping `version` for an OTA under the `appVersion` policy.
- Shipping JS that calls a new native module to old builds; with `appVersion` you must bump `version` and make a store build.
- Publishing to a branch that the build's channel doesn't point to.
- Expecting the update immediately; by default it applies on the next launch.
- Reloading the app automatically in the background, which can interrupt a payment or a camera flow.
