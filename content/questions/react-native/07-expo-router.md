---
id: react-native-expo-router
title: Marketing sends a link `https://shop.example.com/orders/123` and wants it to open the order screen inside the app, with tabs at the bottom. How would you structure this in Expo Router?
alsoAsked: How does file-based routing work in Expo Router?
followUps:
  - q: What is the difference between `useLocalSearchParams` and `useGlobalSearchParams`?
    a: >-
      `useLocalSearchParams` returns the params of the route this component belongs to and only updates when that
      screen's params change. `useGlobalSearchParams` returns the params of whatever route is currently focused, so it
      re-renders on every navigation, even for screens in the background of a stack. Default to the local one; use the
      global one only for things like analytics that genuinely care about the focused URL.
  - q: Why does a universal link open the browser instead of the app?
    a: >-
      Usually verification failed. On iOS the `apple-app-site-association` file must be served over HTTPS from
      `/.well-known/` with your Team ID and bundle ID, and `ios.associatedDomains` must say `applinks:shop.example.com`
      without the protocol. On Android the intent filter needs `autoVerify: true` and `assetlinks.json` must list the
      SHA-256 fingerprint of the key that signed the installed build; Play App Signing uses a different key from your
      upload key, so take the fingerprint from the Play Console.
  - q: How do you rewrite an incoming link that doesn't match your file structure?
    a: >-
      Add `src/app/+native-intent.tsx` and export `redirectSystemPath({ path, initial })`, which returns the path to
      open. It runs outside your React tree, so it can't read auth state, and it must not throw. It is useful for legacy
      URL formats and third-party referral links; on the web, use server redirects instead.
  - q: How do typed routes work, and why might they break in CI?
    a: >-
      With `experiments.typedRoutes` enabled, Expo CLI generates a gitignored `expo-env.d.ts` and route types when the
      dev server starts, and `Href` becomes a union of real routes, so a typo in `router.push` fails type-checking. CI
      never runs `expo start`, so new routes have no types there; run `npx expo customize tsconfig.json` or start the
      dev server in CI before `tsc`.
difficulty: medium
tags: [mobile, routing]
order: 7
answer: >-
  Expo Router maps files in `src/app` to routes, and every route is also a URL, so deep links work without a separate
  linking config. I'd put a root `_layout.tsx` with a `Stack`, and a `(tabs)` group with its own `_layout.tsx` using
  `Tabs`; parentheses group screens under one navigator without adding a URL segment. The order screen would be
  `src/app/orders/[id].tsx`, a dynamic route that reads `id` with `useLocalSearchParams`, so `/orders/123` pushes it on
  the root stack above the tabs. For `https` links I'd set up universal links on iOS with `associatedDomains` and an
  `apple-app-site-association` file, and Android App Links with an `autoVerify` intent filter and `assetlinks.json`; the
  custom `scheme` covers `myapp://` links. A `+not-found.tsx` catches bad URLs, and typed routes make `Href` values
  type-checked. Because a link can carry any `id`, the screen treats it as untrusted input and handles "not found" and
  "not yours".
---

### Definition

| File or folder | Meaning |
| --- | --- |
| `_layout.tsx` | Wraps sibling routes in a navigator (`Stack`, `Tabs`) or a `Slot` |
| `index.tsx` | Default route for its folder |
| `(group)/` | Groups routes under a layout without changing the URL |
| `[id].tsx` | Dynamic segment, read with `useLocalSearchParams` |
| `[...rest].tsx` | Catch-all segment |
| `+not-found.tsx` | Rendered when no route matches |
| `+native-intent.tsx` | Rewrites incoming native deep links before routing |

New SDK 55+ templates keep app code in `src/app`. Since SDK 55, `expo-router` shares the SDK's major version (`~57.x` on SDK 57).

### Example

```text title="src/app"
src/app/
  _layout.tsx          # root Stack
  +not-found.tsx
  (tabs)/
    _layout.tsx        # Tabs
    index.tsx          # /
    account.tsx        # /account
  orders/
    [id].tsx           # /orders/123
```

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="orders/[id]" options={{ title: 'Order' }} />
    </Stack>
  );
}
```

```tsx title="src/app/orders/[id].tsx"
import { Link, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { useOrder } from '@/hooks/use-order';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(/^\d+$/.test(id) ? id : null);

  if (!order.data) return <Text>Order not found</Text>;

  return (
    <View>
      <Text>Order #{order.data.number}</Text>
      <Link href={{ pathname: '/orders/[id]', params: { id: order.data.parentId } }}>Parent order</Link>
    </View>
  );
}
```

```json title="app.json (excerpt)"
{
  "expo": {
    "scheme": "shop",
    "experiments": { "typedRoutes": true },
    "ios": { "associatedDomains": ["applinks:shop.example.com"] },
    "android": {
      "intentFilters": [
        {
          "action": "VIEW",
          "autoVerify": true,
          "data": [{ "scheme": "https", "host": "shop.example.com", "pathPrefix": "/orders" }],
          "category": ["BROWSABLE", "DEFAULT"]
        }
      ]
    }
  }
}
```

### Real-life scenario

Order links in SMS opened the app on iOS but the browser on Android. The `assetlinks.json` file listed the SHA-256 of the upload key, while Play delivered builds signed with the Play App Signing key. Adding the app-signing fingerprint from the Play Console fixed verification on fresh installs. The team also found that a link to a deleted order showed a blank screen, so they added an explicit "not found" state.

### Pitfalls

- Declaring the same screen in two navigators or groups; a route can only live in one place.
- Trusting `id` from a URL. Validate it and let the API decide whether the user may see it.
- Forgetting that changes to `scheme`, `associatedDomains` or `intentFilters` are native and need a new build.
- Using `useGlobalSearchParams` everywhere and re-rendering background screens on every navigation.
