---
id: testing-redux
title: How would you test a Redux cart, from the reducer logic up to a page component that reads from the store?
alsoAsked: How do you test Redux logic?
followUps:
  - q: Would you use a mock store when testing a connected component?
    a: >-
      No. Build a real store with the app's reducers, typically a `setupStore(preloadedState)` helper around
      `configureStore`, and pass it through a custom render. Mock stores only record dispatched actions and never update
      state, so they test wiring rather than behaviour, and the Redux docs recommend against them.
  - q: How do you test an async thunk?
    a: >-
      Dispatch it against a real store with MSW mocking the endpoint, then assert the resulting state, such as the
      status moving to `succeeded` and the items being stored. Asserting the end state is sturdier than asserting the
      exact sequence of `pending` and `fulfilled` actions. Cover the rejected path with an error response too.
  - q: Are selectors worth testing on their own?
    a: >-
      Trivial ones like `state => state.cart.items` are not. Derived selectors that compute totals, apply discounts or
      filter data hold business logic, so test them as pure functions with a hand-built state.
difficulty: medium
tags: [testing, state]
order: 14
answer: >-
  I test Redux by testing reducers as pure functions, selectors with sample state, async thunks with mocked APIs, and
  connected components by rendering them with a test store.
---

### Definition

Redux testing usually involves testing reducers, actions, selectors, and sometimes connected components.

### Real-life scenario

A cart reducer should correctly add items, remove items, and calculate quantity.

### Reducer example

```ts
type CartItem = {
  id: number;
  name: string;
  quantity: number;
};

type CartState = {
  items: CartItem[];
};

type CartAction =
  | { type: "cart/add"; payload: CartItem }
  | { type: "cart/remove"; payload: number };

const initialState: CartState = {
  items: [],
};

function cartReducer(
  state: CartState = initialState,
  action: CartAction
): CartState {
  switch (action.type) {
    case "cart/add":
      return {
        ...state,
        items: [...state.items, action.payload],
      };

    case "cart/remove":
      return {
        ...state,
        items: state.items.filter((item) => item.id !== action.payload),
      };

    default:
      return state;
  }
}
```

### Test

```ts
test("adds item to cart", () => {
  const action: CartAction = {
    type: "cart/add",
    payload: {
      id: 1,
      name: "Laptop",
      quantity: 1,
    },
  };

  const state = cartReducer(initialState, action);

  expect(state.items).toHaveLength(1);
  expect(state.items[0].name).toBe("Laptop");
});
```

### Testing component with Redux provider

```tsx
import { Provider } from "react-redux";

render(
  <Provider store={store}>
    <CartPage />
  </Provider>
);
```
