---
id: react-native-data-offline
title: Drivers use your app in areas with patchy signal. Data goes stale after the app comes back from the background, and actions taken offline get lost. How would you design data fetching and storage?
alsoAsked: How do you handle data fetching, caching and offline support in a React Native app?
followUps:
  - q: Why doesn't `refetchOnWindowFocus` work out of the box in React Native?
    a: >-
      TanStack Query listens for browser `visibilitychange` and `online` events, which don't exist in React Native. You
      connect `focusManager` to `AppState` (active means focused) and `onlineManager` to `expo-network` or NetInfo.
      Screen-level focus is separate: use Expo Router's `useFocusEffect` to refetch when a screen regains focus, or the
      `subscribed` option to pause queries on unfocused screens.
  - q: How do you choose between AsyncStorage, MMKV, SecureStore and SQLite?
    a: >-
      SecureStore for small secrets like refresh tokens. MMKV for fast synchronous key-value reads such as settings or a
      persisted query cache (recent versions need the New Architecture). SQLite (`expo-sqlite`) for structured data you
      query, sort or page offline, such as a day's jobs. AsyncStorage for small, non-sensitive values when you don't
      need speed; `expo-sqlite/kv-store` is a drop-in replacement with sync methods too.
  - q: How do you stop an offline queue from submitting the same action twice?
    a: >-
      Give every queued action a client-generated idempotency key (a UUID created when the user acts) and have the
      server ignore repeats of a key it has already processed. Retries after a timeout, app restarts mid-request and a
      user tapping twice all then collapse into one write.
difficulty: medium
tags: [mobile, data-fetching, storage, networking, state]
order: 13
answer: >-
  I'd use TanStack Query for server state and wire it to mobile signals, since its browser defaults don't apply:
  `focusManager` follows `AppState`, so returning to the foreground refetches stale queries, and `onlineManager` follows
  `expo-network`, so queries and mutations pause offline and resume on reconnect. I'd persist the query cache so the app
  opens with the last known data instead of a spinner. For actions taken offline, I'd queue mutations with
  `setMutationDefaults` so paused mutations can be persisted and resumed after a restart, each with a client-generated
  idempotency key so retries never double-submit. Storage depends on the data: SecureStore for tokens, MMKV or
  AsyncStorage-style key-value for small settings and the cache, and `expo-sqlite` for anything relational or large. The
  UI shows an offline banner and a "pending sync" state, so the user knows what hasn't reached the server yet.
---

### Definition

| Storage | API | Encrypted | Good for |
| --- | --- | --- | --- |
| `@react-native-async-storage/async-storage` | Async key-value strings | No | Small non-sensitive values |
| `expo-sqlite/kv-store` | AsyncStorage-compatible, plus sync methods | No | Drop-in AsyncStorage replacement |
| `react-native-mmkv` | Sync key-value over JSI | Optional key | Settings, persisted caches, hot reads |
| `expo-secure-store` | Async, small values | Keychain / Keystore | Tokens and secrets |
| `expo-sqlite` | SQL, sync and async | Optional (SQLCipher) | Structured offline data, large lists |
| `expo-file-system` | `File`, `Directory`, `Paths` | No | Photos, PDFs, downloads |

### Example

```tsx title="src/providers/query-provider.tsx"
import { useEffect, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import * as Network from 'expo-network';
import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import Storage from 'expo-sqlite/kv-store';
import { api } from '@/services/api';

onlineManager.setEventListener((setOnline) => {
  const sub = Network.addNetworkStateListener((state) => setOnline(!!state.isConnected));
  return () => sub.remove();
});

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, gcTime: 24 * 60 * 60 * 1000 } },
});

queryClient.setMutationDefaults(['confirmDelivery'], {
  mutationFn: (input: { jobId: string; idempotencyKey: string }) => api.confirmDelivery(input),
  retry: 3,
});

const persister = createAsyncStoragePersister({ storage: Storage });

export function QueryProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
    });
    return () => sub.remove();
  }, []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister }}
      onSuccess={() => queryClient.resumePausedMutations()}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
```

```tsx title="src/hooks/use-confirm-delivery.ts"
import { useMutation } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';

export function useConfirmDelivery() {
  const mutation = useMutation<unknown, Error, { jobId: string; idempotencyKey: string }>({
    mutationKey: ['confirmDelivery'],
  });
  return (jobId: string) => mutation.mutate({ jobId, idempotencyKey: Crypto.randomUUID() });
}
```

### Real-life scenario

Drivers confirmed deliveries in a basement car park with no signal. The old code called `fetch` directly, showed an error toast, and dropped the action, so customers never got their "delivered" message. With paused, persisted mutations the confirmation waited in the queue, survived the driver swiping the app away, and submitted once the phone reconnected. The idempotency key meant a timeout-and-retry on a weak signal didn't confirm the delivery twice.

### Pitfalls

- Storing tokens or personal data in AsyncStorage or MMKV without encryption.
- Persisting the whole query cache forever; set `gcTime` and a cache `buster` tied to the app version so schema changes don't load stale shapes.
- Mutations without idempotency keys, which double-submit on retry.
- Trusting `isConnected` alone; captive portals and weak signal report "connected" while requests time out, so also set request timeouts.
- Using synchronous storage calls in render for large values; even fast sync APIs block the JS thread.
