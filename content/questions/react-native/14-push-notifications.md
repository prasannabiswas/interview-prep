---
id: react-native-push-notifications
title: Order-update push notifications reach some Android users but not others, and tapping one opens the home screen instead of the order. How would you design push end to end?
alsoAsked: How do push notifications work in an Expo app?
followUps:
  - q: Why can't you change a channel's importance after release?
    a: >-
      Android lets the app change only a channel's name and description once it exists; importance, sound and vibration
      then belong to the user. If you shipped `default` with low importance, calling `setNotificationChannelAsync` again
      with `MAX` does nothing. Create a new channel id such as `orders-v2`, send to it from the server, and optionally
      delete the old one.
  - q: How do you handle a tap that launches the app from a killed state?
    a: >-
      Listeners attached after launch can miss the response that opened the app. Read it with
      `Notifications.getLastNotificationResponse()` (or `useLastNotificationResponse`) once the navigator is ready,
      route to the URL in its data, then clear it. Attach `addNotificationResponseReceivedListener` for taps while the
      app is running.
  - q: When would you skip the Expo push service and talk to FCM and APNs directly?
    a: >-
      When you already have a messaging platform built on FCM/APNs, need provider features the Expo API doesn't expose,
      or want to avoid another service in the delivery path. You call `getDevicePushTokenAsync` for native tokens and
      send through FCM HTTP v1 and APNs yourself, handling each provider's errors. For most apps the Expo service is
      simpler, since it gives one token format and one API across both platforms.
  - q: Should the app send a push when the user is looking at the same screen?
    a: >-
      Usually not as a banner. `setNotificationHandler` decides what happens to a notification received in the
      foreground, so you can suppress the banner when the user is already on that order and update the screen through
      your realtime connection or a query invalidation instead.
difficulty: medium
tags: [mobile, messaging, native]
order: 14
answer: >-
  On the client I'd use `expo-notifications` in a development build, since Expo Go can't do push on Android. After
  sign-in, and at a moment the user understands, such as "notify me when my order ships", I'd create the Android
  channel, ask for permission, get a token with `getExpoPushTokenAsync({ projectId })`, and register it with the backend
  against the user and device. The channel must exist first: on Android 13+ the permission prompt won't appear until one
  does, and you need it before getting a token. The server sends through the Expo push service, which forwards to FCM
  and APNs using credentials stored in EAS, and it checks push receipts so it can delete tokens that return
  `DeviceNotRegistered`. Each notification carries a `url` in its data, and a response listener plus
  `getLastNotificationResponse()` for cold starts routes the tap with Expo Router. `setNotificationHandler` controls
  foreground behaviour, and on sign-out I'd unregister the token so the next user doesn't get the previous user's
  orders.
---

### Definition

| Piece | Role |
| --- | --- |
| Expo push token | `ExponentPushToken[...]`; one format for iOS and Android via the Expo push service |
| Device token | Raw FCM or APNs token from `getDevicePushTokenAsync`, for sending directly |
| Android channel | Required on Android 8+; must exist before the Android 13+ permission prompt and before getting a token |
| `setNotificationHandler` | Decides banner, list, sound and badge for notifications received in the foreground |
| Response listener | Fires when the user taps a notification |
| Push tickets and receipts | Server-side delivery results; `DeviceNotRegistered` means delete the token |

### Example

```ts title="src/notifications/register.ts"
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPush(): Promise<string | null> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('orders', {
      name: 'Order updates',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  const status = existing.granted ? existing.status : (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}
```

```tsx title="src/notifications/use-notification-routing.ts"
import { useEffect } from 'react';
import { router, type Href } from 'expo-router';
import * as Notifications from 'expo-notifications';

function open(response: Notifications.NotificationResponse | null) {
  const url = response?.notification.request.content.data?.url;
  if (typeof url === 'string' && /^\/orders\/\d+$/.test(url)) router.push(url as Href);
}

export function useNotificationRouting() {
  useEffect(() => {
    open(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
}
```

### Real-life scenario

Order updates reached iPhones and new Android installs but not long-time Android users. The first release had created the `default` channel with low importance, so on those devices notifications arrived silently in the shade. Re-creating the same channel with high importance did nothing because Android locks importance after creation; the fix was a new `orders` channel and a server change to send with that `channelId`. The same release added cold-start handling, so a tap from a killed app finally opened the order.

### Pitfalls

- Asking for notification permission on first launch with no context; many users deny and rarely change it later.
- Testing push in Expo Go or on a simulator without push support instead of a development build on a device.
- Ignoring push receipts, so dead tokens pile up and delivery stats look worse than they are.
- Trusting `data.url` blindly; only route to known paths.
- Forgetting to remove the token on sign-out on shared devices.
