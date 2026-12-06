---
id: react-native-mobile-security
title: A security review of your React Native app finds a payment-provider secret key in the JS bundle and a deep link that cancels orders without confirmation. How do you respond, and what are the app's real security boundaries?
alsoAsked: How do you secure a React Native app?
followUps:
  - q: Should you add certificate pinning?
    a: >-
      Only with a plan for rotation. Pinning stops a man-in-the-middle with a trusted but rogue certificate, which
      matters for banking-grade apps on hostile networks. The cost is that a certificate or CA change you didn't plan
      for breaks every installed app until users update from the store, so pin public keys, include backup pins, monitor
      expiry, and know it can still be bypassed on a rooted device. For most apps, HTTPS with server-side auth and
      short-lived tokens is the better spend.
  - q: Doesn't enabling R8 and shipping Hermes bytecode protect the code?
    a: >-
      No. R8 shrinks and renames Java and Kotlin classes; it doesn't touch your JavaScript. Hermes bytecode is a
      compiled format, not encryption, and open-source tools can disassemble it, while string constants like URLs and
      keys stay readable. Treat both as size and startup optimisations, not as security controls.
  - q: How should OAuth sign-in work in a mobile app?
    a: >-
      Use the system browser (an auth session via `expo-auth-session` or `expo-web-browser`) with the authorization code
      flow and PKCE, so the app never sees the user's password and an intercepted redirect code is useless without the
      code verifier. Don't embed a client secret in the app, and prefer a verified universal link or App Link for the
      redirect over a custom scheme that another app could also register.
  - q: How do you stop people calling your API with a scripted copy of the app's requests?
    a: >-
      You can't fully, because the app is on their device. Authenticate users, rate-limit per user and per device,
      validate everything server-side, and for high-value endpoints add platform attestation (Play Integrity on Android,
      App Attest on iOS) so the server can check that a request comes from a genuine install of your app.
difficulty: medium
tags: [mobile, security, auth]
order: 20
answer: >-
  The first rule is that everything shipped in the app is public. The JS bundle, `EXPO_PUBLIC_` values, Hermes bytecode
  and native strings can all be extracted from the APK or IPA, so I'd rotate that payment key immediately and move every
  call that needs it to our backend; the app only gets short-lived, per-user tokens or a publishable key designed to be
  public. Secrets on the device go in `expo-secure-store`, which uses the iOS Keychain and Keystore-backed encryption on
  Android, never in AsyncStorage, and sensitive actions can require biometrics. Deep links are untrusted input: any app
  or web page can open a custom scheme, so link handlers validate params and only navigate, while destructive actions
  like cancelling an order still need the user to confirm in the app and the server to authorise them. R8 obfuscation
  and Hermes bytecode make reverse engineering slower but are not protection, and certificate pinning is a trade-off
  that needs a rotation plan. Real security lives on the server: authenticate every request, authorise per user, and
  rate-limit.
---

### Definition

| Threat | Control | Not a control |
| --- | --- | --- |
| Secrets extracted from the app | Keep secrets on the server; publishable keys only | `EXPO_PUBLIC_` variables, EAS "secret" visibility, obfuscation |
| Stolen tokens on device | `expo-secure-store` (Keychain / Keystore), short-lived access tokens | AsyncStorage, MMKV without encryption |
| Malicious deep links | Validate params, confirm destructive actions, verified universal links / App Links | Custom schemes as proof of origin |
| Network interception | HTTPS everywhere; pinning with backup pins if justified | Hiding the API URL |
| Reverse engineering | Server-side checks, attestation for high-value calls | R8, Hermes bytecode, root detection alone |
| Leaks in logs | No tokens or personal data in logs; strip `console.*` in production | Assuming release logs are private |

### Example

```tsx title="src/app/orders/[id]/cancel.tsx"
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Button, Text, View } from 'react-native';
import { useCancelOrder, useOrder } from '@/hooks/orders';

export default function CancelOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = /^\d{1,12}$/.test(id ?? '') ? id : null;
  const order = useOrder(orderId);
  const cancel = useCancelOrder();

  const data = order.data;
  if (!orderId || order.isError) return <Text>We couldn't find that order.</Text>;
  if (!data) return null;

  const confirm = () =>
    Alert.alert('Cancel order?', `Order #${data.number} will be cancelled.`, [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => cancel.mutate(orderId, { onSuccess: () => router.back() }) },
    ]);

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Text>Order #{data.number}</Text>
      <Button title="Cancel this order" onPress={confirm} />
    </View>
  );
}
```

```ts title="src/auth/secure-tokens.ts"
import * as SecureStore from 'expo-secure-store';

export async function saveRefreshToken(token: string) {
  await SecureStore.setItemAsync('refreshToken', token, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
  });
}

export async function savePaymentPin(pinHash: string) {
  await SecureStore.setItemAsync('paymentPin', pinHash, { requireAuthentication: true });
}
```

### Real-life scenario

A pentest unzipped the APK, ran `strings` over the Hermes bundle, and found a payment provider's secret key that had been added as `EXPO_PUBLIC_PAYMENT_KEY` "temporarily". The team rotated the key the same day, moved payment-intent creation to the backend, and added a CI check that fails the build if any `EXPO_PUBLIC_` variable name contains `SECRET` or `PRIVATE`. The same review found a `shop://orders/123/cancel` link that cancelled immediately; it now opens a confirmation screen, and the API checks that the order belongs to the caller.

### Pitfalls

- Believing a value is hidden because it's in an environment variable or minified code.
- Performing actions straight from a deep link or push payload without validation and confirmation.
- Logging tokens, OTPs or full API responses, which end up in device logs and crash reports.
- Pinning a single leaf certificate with no backup, then bricking the app at renewal.
- Relying on root or jailbreak detection as a security boundary; it is a speed bump.
