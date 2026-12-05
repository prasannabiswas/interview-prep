| Topic | One-line answer |
| --- | --- |
| Box model | Content + padding + border + margin. |
| `block` | Full width and new line. |
| `inline` | Same line and content width. |
| `inline-block` | Same line but supports width and height. |
| Positioning | `static`, `relative`, `absolute`, `fixed`, `sticky`. |
| `relative` | Moves from original position. |
| `absolute` | Positioned relative to nearest positioned parent. |
| `fixed` | Fixed to viewport. |
| `sticky` | Sticks after scroll threshold, within its parent. |
| Flexbox | One-dimensional layout: row or column. |
| Grid | Two-dimensional layout: rows and columns. |
| Specificity | Decides which CSS rule wins. Priority: inline style > ID > class > element (`!important` beats all). |
| z-index | Controls stacking order of positioned elements (and flex/grid items). |
| Pseudo-class | State, like `:hover`. |
| Pseudo-element | Part of element, like `::before`. |
| Transition | Two-state smooth change. |
| Animation | Keyframe-based movement. |
| Responsive design | UI adapts to different screen sizes. |
| Responsive layout | Flexible units + media queries + flex/grid + responsive images. |
| Media queries | Apply CSS based on screen width/device. |
| Critical CSS | CSS needed for above-the-fold content. |

**Center a div**

```css
.parent {
  display: flex;
  justify-content: center;
  align-items: center;
}
```
