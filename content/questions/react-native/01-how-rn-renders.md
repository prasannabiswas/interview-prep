---
id: react-native-how-rn-renders
title: A colleague calls React Native "a WebView with extra steps". How would you explain what actually happens between your JSX and the pixels on screen?
alsoAsked: How does React Native render UI, and which threads are involved?
followUps:
  - q: If the JS thread is blocked for 500 ms, what still works and what freezes?
    a: >-
      Anything owned by the UI thread keeps going: a `ScrollView` still scrolls, native stack transitions still animate,
      and Reanimated worklets still run. What freezes is anything that needs JavaScript: `onPress` handlers, state
      updates, `Animated` animations without the native driver, and data that arrives from the network but has to be
      rendered. That is why "the list scrolls but the button does nothing" is a classic JS-thread symptom.
  - q: What does Hermes change compared with running the bundle on JavaScriptCore?
    a: >-
      Hermes compiles JavaScript to bytecode at build time, so the device skips parsing and starts faster with less
      memory. It is the default engine, Hermes V1 became the default in React Native 0.84, and the built-in JSC was
      removed in 0.81; apps that still want JSC use the community package. Hermes also powers React Native DevTools
      debugging and profiling.
  - q: Can React Native ever render something on the UI thread without going through JavaScript?
    a: >-
      Yes. With the New Architecture's renderer, a high-priority event on the UI thread can run the render pipeline
      synchronously there. Libraries also do it on purpose: Reanimated runs worklets on a separate JS runtime on the UI
      thread and updates view props directly, which is how gesture-driven animations stay smooth while React is busy.
difficulty: easy
tags: [mobile, rendering, architecture]
order: 1
answer: >-
  React Native does not draw HTML. Your components run as JavaScript on the Hermes engine, React builds a tree of host
  components like `View` and `Text`, and the renderer turns that into real platform views: `UIView` on iOS and
  `android.view.View` on Android. React's render phase and Yoga layout normally run on the JS thread, and only the UI
  (main) thread can create and change native views, so finished trees are mounted there. Native work such as networking,
  image decoding and many native module calls runs on background threads. Because the output is native views, you get
  platform scrolling, text input, accessibility and gestures for free, which a WebView cannot match. The practical rule
  is to keep the JS thread free, because if it is busy, taps and JS-driven updates stall even though native scrolling
  keeps working.
---

### Definition

| Piece | What it does |
| --- | --- |
| JS thread | Runs your bundle on Hermes: React rendering, state, effects, business logic |
| UI (main) thread | The only thread that can touch host views; handles touches, native scrolling and mounting |
| Background threads | Native networking, image decoding, file I/O and native module work |
| Renderer (Fabric) | C++ renderer that turns React's tree into a shadow tree, runs Yoga layout and mounts native views |
| Hermes | JS engine that runs precompiled bytecode; the default engine, with Hermes V1 the default since RN 0.84 |

The render pipeline has three phases: **render** (React creates elements and a C++ shadow tree), **commit** (Yoga calculates layout and the new tree is promoted) and **mount** (the UI thread applies the changes to native views).

### Example

```tsx title="src/app/index.tsx"
import { useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';

function slowWork() {
  const end = Date.now() + 800;
  while (Date.now() < end) {}
}

export default function Home() {
  const [count, setCount] = useState(0);

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 12 }}>
      <Pressable onPress={() => { slowWork(); setCount((c) => c + 1); }}>
        <Text>Tapped {count} times</Text>
      </Pressable>
      {Array.from({ length: 50 }, (_, i) => <Text key={i}>Row {i}</Text>)}
    </ScrollView>
  );
}
```

Tap the button and immediately try to scroll: the list scrolls (UI thread), but the counter and any further taps wait 800 ms (JS thread).

### Real-life scenario

A product list parsed a 4 MB JSON response synchronously after every pull-to-refresh. Users reported that the screen "froze but still scrolled". The Perf Monitor showed the UI frame rate at 60 and the JS frame rate near zero during the parse. Moving the transformation to the server and paginating the response fixed it without touching any UI code.

### Pitfalls

- Thinking React Native renders to a canvas or DOM. It mounts real native views, so platform differences in fonts, shadows and text input are real.
- Judging performance in a debug build. Development mode is much slower on the JS thread; always test release builds.
- Leaving `console.log` in hot paths. Logging costs JS-thread time in release builds too.
- Blaming "React Native is slow" when the real problem is heavy synchronous work on the JS thread.
