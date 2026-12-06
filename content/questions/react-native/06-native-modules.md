---
id: react-native-native-modules
title: The app needs a device capability no library exposes. Would you write an Expo module or a Turbo Native Module, and how would you decide?
alsoAsked: How do you write a native module in React Native today?
followUps:
  - q: Why does the Turbo Module spec file have to start with `Native`?
    a: >-
      Codegen looks for spec files that follow the naming convention, a file such as `NativeLocalStorage.ts` exporting
      an interface that extends `TurboModule`, inside the `jsSrcsDir` from `codegenConfig`. It reads only the types in
      that file to generate the Objective-C protocol, the Java/Kotlin base class and the C++ JSI glue. If the file is
      misnamed or uses types Codegen can't understand, no native interface is generated and the build fails.
  - q: When should a native method be synchronous?
    a: >-
      Only when it returns quickly from memory, such as reading a cached value or a system flag. Synchronous calls block
      the JS thread until native code returns, so anything that touches disk, network, the camera or a slow system
      service should be async (`AsyncFunction` in Expo modules, a `Promise` return in a Turbo Module spec).
  - q: How do you expose a native UI component rather than functions?
    a: >-
      In the Expo Modules API you declare `View(MyView.self)` (Swift) or `View(MyView::class)` (Kotlin) with `Prop`
      setters and events, and render it from JS with the view manager helper. In core React Native you write a Fabric
      Native Component: a TypeScript spec using `codegenNativeComponent`, Codegen, and a native view class on each
      platform. Either way the result is a real native view inside the React tree.
difficulty: hard
tags: [mobile, native, architecture, senior]
order: 6
answer: >-
  First I'd check React Native Directory and the Expo SDK, because the cheapest native module is one you don't maintain.
  If I do need one, I'd usually write a local Expo module: `npx create-expo-module@latest --local` creates it under
  `modules/`, I write Swift and Kotlin with a small DSL (`Name`, `Function`, `AsyncFunction`, `Events`, `View`), and it
  autolinks and supports the New Architecture through JSI. I'd choose a Turbo Native Module when I need C++, want to
  share one C++ implementation across platforms, or can't depend on the `expo` package, accepting the extra Codegen
  setup: a typed `Native*.ts` spec, `codegenConfig` in `package.json`, and native classes that implement the generated
  interfaces. Either way I keep the surface small, make slow work async, and type the JS side so callers can't pass the
  wrong shape. Any new native module needs a new store build; it can never ship over the air.
---

### Definition

| | Expo Modules API | Turbo Native Module |
| --- | --- | --- |
| Languages | Swift, Kotlin | Objective-C++/Swift, Java/Kotlin, optional C++ |
| Interface | DSL in native code; JS types written by you | TypeScript spec; Codegen generates native interfaces |
| Setup | `npx create-expo-module@latest --local`; autolinked | Spec file, `codegenConfig`, register module class |
| Native views | `View(...)` with `Prop` and events | Fabric Native Component with `codegenNativeComponent` |
| Best for | Most app-specific modules | C++ sharing, low-level access, no `expo` dependency |
| Transport | JSI | JSI |

### Example

```swift title="modules/device-health/ios/DeviceHealthModule.swift"
import ExpoModulesCore

public class DeviceHealthModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DeviceHealth")

    Function("isLowPowerMode") {
      return ProcessInfo.processInfo.isLowPowerModeEnabled
    }

    AsyncFunction("freeDiskBytes") { () -> Int64 in
      let attrs = try FileManager.default.attributesOfFileSystem(forPath: NSHomeDirectory())
      return (attrs[.systemFreeSize] as? NSNumber)?.int64Value ?? 0
    }
  }
}
```

```kotlin title="modules/device-health/android/src/main/java/expo/modules/devicehealth/DeviceHealthModule.kt"
package expo.modules.devicehealth

import android.content.Context
import android.os.Environment
import android.os.PowerManager
import android.os.StatFs
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DeviceHealthModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DeviceHealth")

    Function("isLowPowerMode") {
      val power = appContext.reactContext?.getSystemService(Context.POWER_SERVICE) as? PowerManager
      power?.isPowerSaveMode ?: false
    }

    AsyncFunction("freeDiskBytes") {
      StatFs(Environment.getDataDirectory().path).availableBytes
    }
  }
}
```

```ts title="modules/device-health/index.ts"
import { requireNativeModule } from 'expo-modules-core';

type DeviceHealth = {
  isLowPowerMode(): boolean;
  freeDiskBytes(): Promise<number>;
};

export default requireNativeModule<DeviceHealth>('DeviceHealth');
```

The Turbo Native Module equivalent starts from a spec that Codegen reads:

```ts title="specs/NativeDeviceHealth.ts"
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  isLowPowerMode(): boolean;
  freeDiskBytes(): Promise<number>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('NativeDeviceHealth');
```

### Real-life scenario

An offline-first field app kept failing to save photos on cheap Android phones with full storage, and the error surfaced only as a generic write failure. The team wrote a local Expo module with `freeDiskBytes()` and `isLowPowerMode()`, checked free space before capturing, and showed a clear "free up space" message. It took about an hour per platform, shipped in the next store build, and avoided a third-party package that pulled in an analytics SDK they didn't want.

### Pitfalls

- Making disk, network or camera calls synchronous. They block the JS thread.
- Writing a module for something Expo or a maintained library already does, then owning it across every SDK upgrade.
- Shipping JS that calls a new native module in an OTA update to builds that don't contain it. The call crashes; bump the runtime version.
- Hand-writing JS types that drift from the native signatures. Keep the TS type next to the module and test both platforms.
