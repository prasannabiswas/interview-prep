---
id: react-native-auth-flow
title: On cold start, signed-in users briefly see the login screen before jumping to the home screen, and some get logged out at random. How would you rebuild the auth flow?
alsoAsked: How do you implement authentication and protected routes in an Expo Router app?
followUps:
  - q: Why are several requests failing with 401 at once a problem for refresh tokens?
    a: >-
      If each failed request starts its own refresh and the server rotates refresh tokens, the first refresh succeeds
      and invalidates the old token, so every other refresh fails and the user is logged out. Make refresh
      single-flight: keep one in-progress promise, let every 401 wait for it, then retry with the new access token.
  - q: Why use `Stack.Protected` instead of a `<Redirect>` in a `useEffect`?
    a: >-
      A redirect inside a screen means the protected screen mounts first and then navigates away, which flashes and
      leaves history entries the back button can return to. `Stack.Protected` removes the screens from the navigator
      while `guard` is false, and when the guard flips, Expo Router sends the user to the anchor or first available
      screen. It is client-side only; the API must still check every token.
  - q: A user uninstalls and reinstalls the app on iOS and is still signed in. Why?
    a: >-
      SecureStore uses the iOS Keychain, and Keychain items can survive an uninstall when the app is reinstalled with
      the same bundle ID, while Android Keystore-backed data does not. If you want a clean slate after reinstall, store
      a "has launched" flag in normal storage (which is wiped on uninstall) and clear SecureStore when it is missing.
  - q: Where should the access token live?
    a: >-
      In memory, and the refresh token in SecureStore. A short-lived access token in memory never touches disk, and on
      cold start you use the stored refresh token to get a new one while the splash screen is still up. Never put tokens
      in AsyncStorage, which is unencrypted.
difficulty: medium
tags: [mobile, auth, routing, security]
order: 8
answer: >-
  The flash happens because the app renders before the session is restored. Reading SecureStore is async, so the first
  render thinks the user is signed out. I'd call `SplashScreen.preventAutoHideAsync()` at module level, restore the
  session in a provider with an explicit `loading | signedIn | signedOut` status, and hide the splash only when it is no
  longer `loading`. Navigation would use `Stack.Protected` from Expo Router (since SDK 53): the app group is guarded by
  `signedIn` and the sign-in screen by `signedOut`, so protected screens are never mounted for a signed-out user and
  there is no redirect flicker. The refresh token goes in `expo-secure-store` (Keychain and Keystore-backed encryption),
  never AsyncStorage, and the access token stays in memory. The random logouts are usually concurrent 401s each
  triggering a refresh with a rotating refresh token, so I'd make refresh single-flight and only sign out when the
  refresh itself is rejected.
---

### Definition

| Piece | Job |
| --- | --- |
| `expo-splash-screen` | `preventAutoHideAsync()` keeps the native splash until you call `hideAsync()` |
| Session provider | Restores tokens once, exposes `status`, `signIn`, `signOut` |
| `Stack.Protected guard` | Screens exist only while `guard` is true; Expo Router v5+ (SDK 53+) |
| `expo-secure-store` | iOS Keychain; Android SharedPreferences encrypted with the Keystore |
| Single-flight refresh | One refresh request at a time; other 401s wait for it |

### Example

```tsx title="src/app/_layout.tsx"
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SessionProvider, useSession } from '@/auth/session';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { status } = useSession();

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
  }, [status]);

  if (status === 'loading') return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status === 'signedIn'}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <RootNavigator />
    </SessionProvider>
  );
}
```

```ts title="src/auth/api-client.ts"
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
let accessToken: string | null = null;
let refreshing: Promise<string | null> | null = null;

function refreshAccessToken() {
  refreshing ??= (async () => {
    const refreshToken = await SecureStore.getItemAsync('refreshToken');
    if (!refreshToken) return null;
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const tokens: { accessToken: string; refreshToken: string } = await res.json();
    await SecureStore.setItemAsync('refreshToken', tokens.refreshToken);
    accessToken = tokens.accessToken;
    return accessToken;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function apiFetch(path: string, init: RequestInit = {}, onSignedOut?: () => void) {
  const send = (token: string | null) =>
    fetch(`${API_URL}${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } });

  const res = await send(accessToken);
  if (res.status !== 401) return res;

  const token = await refreshAccessToken();
  if (!token) {
    onSignedOut?.();
    return res;
  }
  return send(token);
}
```

### Real-life scenario

A field app's home screen fired five queries on launch. When the access token had expired overnight, all five got 401 and each started a refresh. The server rotated refresh tokens, so four of the five refreshes were rejected and the client signed the user out. Making refresh single-flight fixed the "random" logouts, and gating the navigator on `status !== 'loading'` with the splash held removed the login-screen flash.

### Pitfalls

- Rendering the navigator before the session is restored, which causes the flash and wrong redirects.
- Storing tokens in AsyncStorage, which is unencrypted and readable on a rooted or jailbroken device.
- Signing the user out on any 401 instead of only when the refresh itself fails.
- Treating `Stack.Protected` as security. It hides screens; the server must still authorize every request.
- Forgetting to clear the query cache and push token registration on sign-out, so the next user sees stale data.
