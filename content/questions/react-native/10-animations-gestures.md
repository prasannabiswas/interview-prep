---
id: react-native-animations-gestures
title: A swipe-to-dismiss card follows the finger smoothly on an iPhone but lags and stutters on Android whenever data is loading. Why, and how would you rebuild it?
alsoAsked: How do Reanimated and Gesture Handler work, and why do JS-driven animations jank?
followUps:
  - q: What is a worklet, and what can't you do inside one?
    a: >-
      A worklet is a function that Reanimated's Babel plugin marks so it can be copied to and run on a separate JS
      runtime on the UI thread. It can read shared values and captured constants, but not React state setters, most
      closures over mutable JS objects, or arbitrary libraries. To call back into React, schedule a function on the RN
      runtime: in Reanimated 4 that is `scheduleOnRN` from `react-native-worklets`, which replaces `runOnJS`.
  - q: What changed in Reanimated 4?
    a: >-
      It supports only the New Architecture, the worklets runtime moved into the separate `react-native-worklets`
      package (the Babel plugin is `react-native-worklets/plugin`; `babel-preset-expo` configures it automatically), and
      it adds CSS-style animations and transitions next to shared-value animations. `useAnimatedGestureHandler` was
      removed in favour of the Gesture Handler 2 `Gesture` API.
  - q: When is the built-in `Animated` API with `useNativeDriver` enough?
    a: >-
      For simple fire-and-forget animations of transform and opacity, like a fade-in or a pulsing badge. The native
      driver hands the whole animation to native code up front, so a busy JS thread can't stall it. It can't react to a
      gesture frame by frame without JS, so anything finger-driven or interruptible belongs in Reanimated.
difficulty: medium
tags: [mobile, performance, rendering]
order: 10
answer: >-
  The card is probably driven from the JS thread: a pan responder or `onGestureEvent` updates React state, React
  re-renders, and the new position is sent to native. When the JS thread is busy parsing data or rendering a list,
  frames are skipped, and Android devices with slower CPUs show it first. I'd rebuild it with Gesture Handler and
  Reanimated so the whole loop stays on the UI thread. `Gesture.Pan()` callbacks run as worklets, they write to a
  `useSharedValue`, and `useAnimatedStyle` maps that value to a transform without React re-rendering. On release I'd
  animate back with `withSpring` or off-screen with `withTiming`, and only cross back to React with `scheduleOnRN` to
  remove the item. Reanimated 4 requires the New Architecture and the `react-native-worklets` package; I'd animate
  `transform` and `opacity` rather than layout props like `width` or `top`, which force a layout pass every frame.
---

### Definition

| Tool | Runs on | Use for |
| --- | --- | --- |
| `useState` + re-render | JS thread | Never for per-frame motion |
| `Animated` + `useNativeDriver` | Native after start | Fire-and-forget transform/opacity animations |
| Reanimated shared values + worklets | UI thread runtime | Gesture-driven, interruptible animations |
| Reanimated CSS animations/transitions (v4) | UI thread | Declarative keyframes and style transitions |
| Gesture Handler `Gesture.*` | Native recognisers; callbacks as worklets | Pan, pinch, tap, composed gestures |
| `LayoutAnimation` | Native | One-off layout changes |

### Example

```tsx title="src/components/SwipeCard.tsx"
import { Dimensions, Text } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const WIDTH = Dimensions.get('window').width;

export function SwipeCard({ title, onDismiss }: { title: string; onDismiss: () => void }) {
  const x = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((e) => {
      x.value = e.translationX;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > WIDTH * 0.35) {
        x.value = withTiming(Math.sign(e.translationX) * WIDTH, { duration: 180 }, (finished) => {
          if (finished) scheduleOnRN(onDismiss);
        });
      } else {
        x.value = withSpring(0);
      }
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { rotate: `${x.value / 25}deg` }],
    opacity: 1 - Math.min(Math.abs(x.value) / WIDTH, 0.6),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ padding: 24, borderRadius: 16, backgroundColor: 'white' }, style]}>
        <Text>{title}</Text>
      </Animated.View>
    </GestureDetector>
  );
}
```

The app root must be wrapped in `GestureHandlerRootView` for gestures to work.

### Real-life scenario

A delivery app's "swipe to confirm pickup" slider used `PanResponder` and `setState`. While the order list refreshed in the background, the slider froze mid-swipe and drivers double-swiped, sometimes confirming twice. Rewriting it with `Gesture.Pan` and a shared value kept it at 60 fps during refreshes, and the confirm call moved to a single `scheduleOnRN` at the end of the gesture with an in-flight guard.

### Pitfalls

- Reading `x.value` during React render or setting React state in `onUpdate`; both pull work back onto the JS thread.
- Animating `width`, `height`, `top` or `margin` when `transform` would do; layout props cost a layout pass per frame.
- Forgetting `GestureHandlerRootView`, so gestures silently never fire.
- Nesting a horizontal pan inside a vertical list without `activeOffsetX`, so the list and the card fight over the touch.
- Mismatched `react-native-reanimated` and `react-native-worklets` versions; install both with `npx expo install`.
