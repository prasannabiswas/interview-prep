---
id: react-native-new-architecture
title: Your team is still on the Legacy Architecture and wants to upgrade to RN 0.86. Explain what the New Architecture changed and why the old bridge had to go.
alsoAsked: What are JSI, Fabric, TurboModules and Codegen in React Native?
followUps:
  - q: Can you still set `newArchEnabled=false` on a current version?
    a: >-
      No. From React Native 0.82 the setting is ignored and the app always runs on the New Architecture; Expo SDK 55
      removed the `newArchEnabled` option from app config. React Native 0.81 and Expo SDK 54 were the last versions that
      allowed the Legacy Architecture, so a team still on it must first get to 0.81 or SDK 54 with the New Architecture
      turned on, fix what breaks, and only then move forward.
  - q: What does `useLayoutEffect` gain on the New Architecture?
    a: >-
      Layout can be read synchronously, so you can measure a view in `useLayoutEffect` and set state that positions a
      tooltip before the frame is painted. On the old bridge, measuring was asynchronous, so the tooltip rendered in the
      wrong place for a frame and then jumped.
  - q: A third-party library hasn't been migrated. Does it still work?
    a: >-
      Often yes, through the interop layer that wraps old native modules and components. The interop layer does not
      support custom shadow nodes or concurrent features, and React Native has said it will be removed in a future
      release. Check the library on React Native Directory; if it is unmaintained, replace it or write a small Expo
      module rather than relying on the interop layer.
  - q: What does "bridgeless" mean in practice?
    a: >-
      The runtime no longer starts or depends on the bridge at all: native modules, timers and globals are bound
      directly through JSI. Bridgeless mode became the default with the New Architecture in 0.74, and since 0.82 there
      is no Legacy Architecture to fall back to. APIs that reached into the bridge, such as `CatalystInstance` on
      Android, are being removed.
difficulty: hard
tags: [mobile, architecture, native, rendering, senior]
order: 2
answer: >-
  The old architecture sent every call between JavaScript and native as serialized JSON messages over an asynchronous,
  batched bridge. That made frequent updates slow, made synchronous calls impossible, and let the JS and native trees
  drift out of sync, which showed up as blank list areas and layout jumps. The New Architecture replaces it with JSI, a
  C++ interface that lets JavaScript hold references to native objects and call them directly, synchronously if needed.
  On top of JSI, Fabric is the new C++ renderer with immutable, thread-safe trees, synchronous layout reads and full
  support for concurrent React features like transitions and Suspense. Turbo Native Modules load lazily and are
  type-safe, because Codegen generates the native interfaces from a typed TypeScript spec. It became the default in
  0.76, and since 0.82 it is the only architecture, so upgrading means migrating or replacing every native library that
  never moved over.
---

### Definition

| Old | New | What changed |
| --- | --- | --- |
| Async JSON bridge | JSI (JavaScript Interface) | Direct C++ calls between JS and native; no serialization; sync or async |
| Paper renderer | Fabric | C++ renderer shared across platforms; immutable trees; sync layout; concurrent React |
| Native Modules | Turbo Native Modules | Lazy loading, typed contract, sync methods possible |
| Hand-written glue | Codegen | Generates native interfaces from a typed JS/TS spec at build time |
| Bridge startup | Bridgeless | Runtime boots without the bridge; globals bound directly from C++ |

| Version | Milestone |
| --- | --- |
| 0.74 (Apr 2024) | Bridgeless mode on by default when the New Architecture is enabled |
| 0.76 (Oct 2024) | New Architecture enabled by default |
| 0.80 (Jun 2025) | Legacy Architecture frozen: no new fixes or features |
| 0.82 (Oct 2025) | New Architecture only; `newArchEnabled=false` ignored |
| 0.84 (Feb 2026) | Legacy Architecture code no longer included in iOS builds |

### Example

```ts title="Old bridge vs JSI"
// Old architecture: async, callback-based, value must be serialisable
NativeModules.Device.getBatteryLevel((level: number) => {
  setLevel(level);
});

// New architecture: Turbo Native Module called through JSI
import NativeDevice from './specs/NativeDevice';
const level = NativeDevice.getBatteryLevel();
```

```tsx title="src/components/Tooltip.tsx"
import { useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

export function Tooltip({ label }: { label: string }) {
  const ref = useRef<View>(null);
  const [above, setAbove] = useState(false);

  useLayoutEffect(() => {
    ref.current?.measureInWindow((_x, y) => setAbove(y > 400));
  }, []);

  return (
    <View ref={ref} style={{ transform: [{ translateY: above ? -40 : 40 }] }}>
      <Text>{label}</Text>
    </View>
  );
}
```

On Fabric the measurement and the state update land in the same frame, so the tooltip never flashes in the wrong spot.

### Real-life scenario

A team on 0.73 with the Legacy Architecture wanted React 19 and Reanimated 4. They first upgraded to Expo SDK 54 (RN 0.81) with the New Architecture turned on, ran every screen in a release build, and found two abandoned native libraries: an old date picker and a custom map overlay that used custom shadow nodes. They replaced the picker with a maintained one and rewrote the overlay as a small Expo module. Only then did they move on to SDK 55 and later, where the Legacy Architecture no longer exists.

### Pitfalls

- Jumping straight from the Legacy Architecture to 0.82+. Go through 0.81 / SDK 54 with the New Architecture enabled first.
- Assuming the interop layer is permanent. It is a migration aid and is scheduled for removal.
- Treating synchronous JSI calls as free. A slow synchronous native call blocks the JS thread just like slow JavaScript.
- Forgetting libraries that require the New Architecture work in reverse: Reanimated 4 and FlashList v2 will not run on the old one.
