---
id: react-native-list-performance
title: A catalogue screen with 2,000 products shows blank gaps while scrolling and stutters on mid-range Android phones. How do you fix it?
alsoAsked: How do you optimise FlatList performance, and when would you use FlashList?
followUps:
  - q: What does recycling mean in FlashList, and what bug does it introduce?
    a: >-
      FlashList reuses a small pool of row components as you scroll, re-rendering an old row with a new item instead of
      mounting a fresh one. Any local state in the row (an expanded flag, a "liked" toggle, a loading image) stays with
      the recycled component and shows up on the wrong item. Keep row state in the item data or a store keyed by id, or
      use FlashList v2's `useRecyclingState` with the item id as a dependency, and set `recyclingKey` on `expo-image`.
  - q: When is `getItemLayout` worth adding to a FlatList?
    a: >-
      When every row has the same height (or the height is computable from the data). It lets FlatList skip measuring,
      jump straight to an index with `scrollToIndex`, and calculate which rows are in the window without waiting for
      layout. If row heights vary and you guess wrong, scrolling jumps, so don't fake it.
  - q: What are the trade-offs of raising `windowSize`?
    a: >-
      `windowSize` is measured in viewport heights; the default 21 means ten screens above, ten below and the visible
      one. Raising it reduces blank areas during fast scrolls but keeps more rows mounted, using more memory and JS
      work. Lowering it saves memory on long lists but shows more blank space, so tune it with a release build on a
      low-end device.
difficulty: medium
tags: [mobile, performance, rendering]
order: 9
answer: >-
  First I'd measure in a release build, because debug builds exaggerate list problems. Blank gaps mean rows render more
  slowly than you scroll, usually because each row does too much on the JS thread or re-renders when it doesn't need to.
  On FlatList I'd give a stable `keyExtractor`, memoise the row component and the `renderItem` callback, add
  `getItemLayout` if rows have a fixed height, and tune `windowSize`, `initialNumToRender` and `maxToRenderPerBatch`.
  For a long, heavy list I'd switch to FlashList v2, which recycles row views instead of mounting new ones, needs no
  size estimates, and only runs on the New Architecture; `getItemType` keeps different row layouts in separate pools.
  Images are often the real cost, so I'd use `expo-image` with properly sized thumbnails from the server, caching, and a
  `recyclingKey`. Finally, I'd move work out of render: precompute formatted prices and dates once when the data
  arrives.
---

### Definition

| Prop / tool | Default | Effect |
| --- | --- | --- |
| `keyExtractor` | index | Stable keys for caching and reordering |
| `getItemLayout` | none | Skips measuring fixed-height rows; enables fast `scrollToIndex` |
| `initialNumToRender` | 10 | Rows rendered on first paint; should just cover the screen |
| `maxToRenderPerBatch` | 10 | Rows per batch; higher means fewer gaps but longer JS blocks |
| `windowSize` | 21 | Viewports kept mounted (10 above, 10 below, 1 visible) |
| `removeClippedSubviews` | `true` on Android | Detaches off-screen views; can drop content on iOS |
| FlashList v2 | | Recycles rows, no size estimates, New Architecture only |

### Example

```tsx title="src/components/ProductList.tsx"
import { memo, useCallback } from 'react';
import { Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';

type Product = { id: string; name: string; priceLabel: string; thumbUrl: string; isBanner?: boolean };

const ProductRow = memo(function ProductRow({ item }: { item: Product }) {
  return (
    <View style={{ flexDirection: 'row', padding: 12, gap: 12 }}>
      <Image
        source={item.thumbUrl}
        recyclingKey={item.id}
        cachePolicy="memory-disk"
        style={{ width: 64, height: 64, borderRadius: 8 }}
      />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1}>{item.name}</Text>
        <Text>{item.priceLabel}</Text>
      </View>
    </View>
  );
});

export function ProductList({ products, onEndReached }: { products: Product[]; onEndReached: () => void }) {
  const renderItem = useCallback(({ item }: { item: Product }) => <ProductRow item={item} />, []);

  return (
    <FlashList
      data={products}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      getItemType={(item) => (item.isBanner ? 'banner' : 'product')}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
    />
  );
}
```

```tsx title="Fixed-height FlatList"
const ROW_HEIGHT = 88;

<FlatList
  data={products}
  renderItem={renderItem}
  keyExtractor={(item) => item.id}
  getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
  windowSize={11}
  initialNumToRender={8}
/>
```

### Real-life scenario

A grocery app's catalogue used FlatList with full-resolution 1200 px product photos and an inline `renderItem` that formatted prices with `Intl.NumberFormat` on every render. On a budget Android phone the JS frame rate dropped to about 20 during fast scrolls. The team asked the API for 128 px thumbnails, formatted prices once when the page arrived, memoised the row, and moved to FlashList. Blank gaps disappeared, and the screen used noticeably less memory.

### Pitfalls

- Inline `renderItem` and inline style objects that break `memo` on every parent render.
- Row-local state in a recycled list showing on the wrong item.
- Using the array index as the key when items can be inserted or removed.
- Nesting a vertical list inside a `ScrollView`, which renders every row at once and disables virtualization.
- Tuning list props in a debug build; the numbers are meaningless there.
