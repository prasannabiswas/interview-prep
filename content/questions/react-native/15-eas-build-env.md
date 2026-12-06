---
id: react-native-eas-build-env
title: Your local release build talks to the right API, but the EAS cloud build ships with `EXPO_PUBLIC_API_URL` undefined. Why, and how should build profiles and environment variables be set up?
alsoAsked: How do EAS Build profiles and environment variables work?
followUps:
  - q: Is an EAS "secret" environment variable safe to use for an API key in the app?
    a: >-
      No, not if the app reads it. Secret visibility only stops the value being shown on the website, in the CLI and in
      logs. Once code references `process.env.EXPO_PUBLIC_X`, the value is inlined into the JS bundle and anyone can
      extract it from the app; Expo's docs say client-side variables can be plain text or sensitive, never secret. Real
      secrets stay on your server.
  - q: Why does `const { EXPO_PUBLIC_API_URL } = process.env` come out undefined?
    a: >-
      Inlining is a static replacement: the bundler only replaces the exact expression
      `process.env.EXPO_PUBLIC_API_URL`. Destructuring, `process.env['EXPO_PUBLIC_API_URL']` and dynamic keys are not
      replaced, and at runtime there is no real `process.env` holding them. Read each variable with dot notation,
      ideally in one `config.ts` that validates them at startup.
  - q: How do you avoid hand-bumping build numbers?
    a: >-
      Set `cli.appVersionSource` to `remote` so EAS stores `versionCode` and `buildNumber`, and `autoIncrement: true` on
      the production profile so each store build gets the next number. Keep the user-facing `version` under your own
      control, because with the `appVersion` runtime policy it also decides which OTA updates a build can receive.
difficulty: medium
tags: [mobile, release, tooling, security]
order: 15
answer: >-
  `EXPO_PUBLIC_` variables are inlined into the JavaScript bundle at build time, so whatever environment the bundler
  sees during the build is what ships. Locally that comes from a `.env` file, but EAS uploads the project the way git
  sees it, honouring `.gitignore` or `.easignore`, so an untracked `.env` never reaches the cloud build and the value is
  undefined. I'd fix it by setting variables per environment in EAS environment variables and pointing each build
  profile at one with the `environment` field, or with the profile's `env` block for non-secret values you'd be happy to
  commit. Profiles would be `development` (dev client, internal), `preview` (release build, internal distribution for
  QA) and `production` (store, auto-incremented build numbers), each with its own update channel. I'd let EAS manage
  signing credentials, and I'd remember that every `EXPO_PUBLIC_` value is visible to anyone who unpacks the app, so
  only public configuration goes there.
---

### Definition

| Concept | Meaning |
| --- | --- |
| Build profile | Named config in `eas.json`; `extends` shares settings |
| `developmentClient` | Builds a development build with `expo-dev-client` |
| `distribution` | `internal` (shareable install link, ad hoc on iOS) or `store` |
| `environment` | Which EAS environment's variables apply: `development`, `preview`, `production` |
| `env` | Inline variables for that profile; only values you would commit |
| `channel` | EAS Update channel baked into the build |
| Visibility | `plain text`, `sensitive` (hidden in logs), `secret` (never readable outside EAS servers) |
| Credentials | EAS can generate and store the Android keystore and iOS certificates and profiles |

### Example

```json title="eas.json"
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "base": { "node": "22.13.0" },
    "development": {
      "extends": "base",
      "developmentClient": true,
      "distribution": "internal",
      "environment": "development"
    },
    "preview": {
      "extends": "base",
      "distribution": "internal",
      "environment": "preview",
      "channel": "preview"
    },
    "production": {
      "extends": "base",
      "environment": "production",
      "channel": "production",
      "autoIncrement": true
    }
  }
}
```

```bash title="Terminal"
eas env:create --environment production --name EXPO_PUBLIC_API_URL --value https://api.example.com --visibility plaintext
eas env:pull --environment development        # write the same values to a local .env
eas build --profile preview --platform android
eas build:inspect --platform android --stage archive --output ./eas-archive   # see what was uploaded
```

```ts title="src/config.ts"
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) throw new Error('EXPO_PUBLIC_API_URL is not set for this build');

export const config = { apiUrl } as const;
```

### Real-life scenario

A team's first EAS production build crashed on the login screen with "Network request failed". Locally everything worked because `.env` held `EXPO_PUBLIC_API_URL`, but `.env` was gitignored, so EAS never received it and the bundle contained `undefined`. They moved the value into EAS environment variables for each environment, added `environment` to every profile, and added the startup check in `config.ts` so a missing variable fails loudly in QA instead of quietly in production.

### Pitfalls

- Putting private API keys in `EXPO_PUBLIC_` variables; they are plain text in the shipped bundle.
- Destructuring or dynamically indexing `process.env`, which defeats inlining.
- Assuming EAS secret visibility protects a value the app itself reads.
- Changing a variable and expecting existing builds to pick it up; inlined values change only with a new build or update.
- Forgetting that `eas update` (SDK 55+) needs `--environment`, so OTA bundles get the same variables as the build.
