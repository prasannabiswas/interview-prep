---
id: react-native-styling-layout
title: A web developer joins your mobile team and their first screen has content under the status bar, a row that won't wrap, and a dropdown that ignores taps on Android. What do you explain about layout in React Native?
alsoAsked: How is styling and layout in React Native different from CSS on the web?
followUps:
  - q: Why does a dropdown positioned below its parent ignore taps on Android?
    a: >-
      On Android, a child drawn outside its parent's bounds with `position: 'absolute'` is still painted, but touches
      are only hit-tested inside the parent's bounds, so taps on the overflowing part go to whatever is underneath, such
      as a map. Render the dropdown higher in the tree (a sibling at screen level or a portal or `Modal`) so its parent
      covers the area, or give the parent enough height.
  - q: What does edge-to-edge mean for an Android app today?
    a: >-
      The app draws behind the status bar and navigation bar, and you inset content yourself. Android 15 enforces it for
      apps targeting API 35, Android 16 removes the opt-out, React Native 0.81 targets API 36, and Expo SDK 54 enabled
      edge-to-edge in all Android apps with no way to disable it. Use `react-native-safe-area-context` insets
      everywhere, and check screens with a keyboard, since `KeyboardAvoidingView` behaviour changes with edge-to-edge.
  - q: What are the trade-offs of NativeWind?
    a: >-
      You get Tailwind class names, shared design tokens with a web app, and fast iteration. The costs are a build-time
      transform and a runtime layer between classes and styles, class names that hide which native style props you are
      really setting, and edge cases around dynamic or conditional classes, pseudo-states and animations. Teams that use
      it usually keep animated and highly dynamic styles in the `style` prop.
difficulty: easy
tags: [mobile, styling, layout]
order: 12
answer: >-
  React Native uses Flexbox through Yoga, but the defaults differ from the web: `flexDirection` is `column`,
  `flexShrink` is `0`, `alignContent` is `flex-start`, and `flex` takes a single number. There is no cascade: styles are
  plain objects on each component, only nested `Text` inherits text styles, and sizes are density-independent numbers
  without units. So a row needs `flexDirection: 'row'` and wrapping needs `flexWrap: 'wrap'` or a child with
  `flexShrink: 1`. Content goes under the status bar because the app draws edge-to-edge, which Android 16 and Expo SDK
  54+ enforce, so insets come from `react-native-safe-area-context`; React Native's own `SafeAreaView` is deprecated
  since 0.81. Platform differences go through `Platform.select` or `.ios.tsx` and `.android.tsx` files. The Android tap
  issue is that touches are only delivered inside a parent's bounds, so an absolutely positioned dropdown hanging
  outside its parent passes taps to whatever is underneath.
---

### Definition

| Property | Web default | React Native default |
| --- | --- | --- |
| `flexDirection` | `row` | `column` |
| `flexShrink` | `1` | `0` |
| `alignContent` | `stretch` | `flex-start` |
| `flex` | Shorthand (`1 1 0%`) | Single number |
| `position` | `static` | `relative` |
| Units | `px`, `rem`, `%`, ... | Unitless density-independent pixels, or `%` strings |
| Inheritance | Cascade | Only nested `<Text>` inherits text styles |

| Need | Tool |
| --- | --- |
| Small per-platform difference | `Platform.select({ ios: ..., android: ... })` |
| Whole component differs | `Button.ios.tsx` and `Button.android.tsx`; import `./Button` |
| Notches, status and navigation bars | `useSafeAreaInsets()` or `SafeAreaView` from `react-native-safe-area-context` |

### Example

```tsx title="src/components/ProductHeader.tsx"
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function ProductHeader({ title, tags }: { title: string; tags: string[] }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <Text style={styles.title} numberOfLines={2}>{title}</Text>
      <View style={styles.tags}>
        {tags.map((tag) => <Text key={tag} style={styles.tag}>{tag}</Text>)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 12, backgroundColor: 'white' },
  title: { fontSize: 20, fontWeight: '600', flexShrink: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#eef2ff',
    ...Platform.select({ ios: { overflow: 'hidden' }, default: {} }),
  },
});
```

### Real-life scenario

An address form had a place-search dropdown absolutely positioned under a text input, on top of a map. On iOS, picking a suggestion worked. On Android, taps on suggestions moved the map pin instead, because the dropdown extended past its parent's bounds and Android delivered the touches to the map below. Rendering the suggestions in a sibling container at screen level that actually covered the area fixed it.

### Pitfalls

- Expecting `display: grid`, CSS selectors, or styles cascading from a parent `View`.
- Hard-coding a status bar height instead of reading safe-area insets, which breaks on notches and edge-to-edge Android.
- Using React Native's deprecated `SafeAreaView`, which only ever worked on iOS.
- Absolutely positioned overlays that hang outside their parent on Android and leak taps.
- Testing layout on one device size; check a small Android phone and a large-font accessibility setting.
