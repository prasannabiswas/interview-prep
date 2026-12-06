---
id: react-native-testing
title: Your React Native app has no tests and every release breaks the login or checkout flow. What testing setup would you introduce, and where would you spend the effort?
alsoAsked: How do you test a React Native app with Jest, React Native Testing Library and E2E tools?
followUps:
  - q: Your component test crashes with "Cannot find native module". What do you do?
    a: >-
      Jest runs in Node, so there is no native code at all. `jest-expo` mocks the native side of the Expo SDK, but a
      third-party or local native module needs a `jest.mock()` that returns the JS surface you use, usually in a setup
      file so every test gets it. If the library ships its own Jest mock, use that; then assert on the mock's calls
      rather than trying to test native behaviour in Jest.
  - q: Maestro or Detox for E2E?
    a: >-
      Maestro is black-box: YAML flows drive the installed app through the accessibility tree, wait automatically, and
      need no changes to the app, which makes it quick to adopt and easy to run on EAS Workflows. Detox is gray-box:
      tests are JavaScript, and it synchronises with the app's network, timers and animations, which reduces flakiness
      for complex flows but needs native build setup. Small teams usually start with Maestro on a handful of critical
      flows.
  - q: How do you test Expo Router navigation without a device?
    a: >-
      Use `renderRouter` from `expo-router/testing-library`, which builds on React Native Testing Library. You pass an
      object that mocks the `app` directory and an `initialUrl`, then assert with `toHavePathname()` or
      `toHaveSegments()`. It is good for checking that a guard sends a signed-out user to sign-in, without rendering the
      real screens.
difficulty: medium
tags: [mobile, testing]
order: 19
answer: >-
  I'd use the testing pyramid, weighted toward what keeps breaking. At the base, Jest with the `jest-expo` preset for
  pure logic such as price calculations, reducers and API mappers, which are fast and cheap. In the middle, React Native
  Testing Library tests for important screens: render the component, find elements the way a user would (by role, label
  or text), interact with `userEvent`, and assert on what appears, with the network mocked at the API-client level.
  Native modules don't exist in Jest, so `jest-expo` mocks the Expo SDK and I `jest.mock()` the rest. At the top, a few
  Maestro flows for login, checkout and the other money paths, run against a release build on EAS or CI, because only a
  real build catches native, navigation and release-only problems. I'd add the E2E flows first for the two flows that
  keep breaking, then grow component tests with each bug fix so the same bug can't return.
---

### Definition

| Layer | Tool | Catches | Cost |
| --- | --- | --- | --- |
| Unit | Jest + `jest-expo` | Logic bugs | Milliseconds |
| Component | `@testing-library/react-native` | Rendering, state, user interaction | Fast, no device |
| Navigation | `expo-router/testing-library` (`renderRouter`) | Route guards, redirects | Fast |
| E2E | Maestro or Detox | Native modules, real navigation, release builds | Minutes, needs a build |

React Native 0.85 moved the core Jest preset to `@react-native/jest-preset`; Expo projects use the `jest-expo` preset, which mocks the native side of the Expo SDK. React Native Testing Library replaces `react-test-renderer`, which doesn't support React 19.

### Example

```tsx title="src/features/auth/__tests__/sign-in-test.tsx"
import { render, screen, userEvent } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { SignInScreen } from '../sign-in-screen';
import { api } from '@/services/api';

jest.mock('expo-secure-store');
jest.mock('@/services/api', () => ({ api: { requestOtp: jest.fn() } }));

test('asks for the code without signing in yet', async () => {
  jest.mocked(api.requestOtp).mockResolvedValue({ sent: true });
  const user = userEvent.setup();

  await render(<SignInScreen />);
  await user.type(screen.getByLabelText('Phone number'), '5550100');
  await user.press(screen.getByRole('button', { name: 'Send code' }));

  expect(await screen.findByText('Enter the 6-digit code')).toBeOnTheScreen();
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
});

test('shows the server error message', async () => {
  jest.mocked(api.requestOtp).mockRejectedValue(new Error('Too many attempts'));
  const user = userEvent.setup();

  await render(<SignInScreen />);
  await user.type(screen.getByLabelText('Phone number'), '5550100');
  await user.press(screen.getByRole('button', { name: 'Send code' }));

  expect(await screen.findByText('Too many attempts')).toBeOnTheScreen();
});
```

```yaml title=".maestro/sign-in.yml"
appId: com.example.shop
---
- launchApp:
    clearState: true
- tapOn: "Phone number"
- inputText: "5550100"
- tapOn: "Send code"
- assertVisible: "Enter the 6-digit code"
```

### Real-life scenario

A team kept shipping releases where checkout broke on Android only, usually because of a keyboard or modal issue that never showed in development. They added three Maestro flows (sign-in, add to cart, pay with a test card) running on every pull request against an internal release build. The first week caught a regression where an absolutely positioned button became untappable on Android. Component tests came next, one per bug fix, and release-day hotfixes dropped sharply.

### Pitfalls

- Testing implementation details (state values, internal functions) instead of what the user sees.
- Snapshot tests of whole screens that change on every style tweak and get updated without being read.
- Mocking so much that tests only check the mocks; mock at the boundary (API client, native module), not inside components.
- Running E2E only against debug builds, missing release-only bugs.
- Leaving real network calls in unit tests, which makes them slow and flaky.
