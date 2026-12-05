| Topic | One-line answer |
| --- | --- |
| Components | Reusable UI blocks. |
| Props | Data passed from parent to child. Read-only. |
| State | Internal component data that can change. |
| `useState` | Adds state in functional components. |
| `useEffect` | Runs side effects like API calls, timers, subscriptions. |
| `useEffect(fn, [])` | Runs once when the component mounts. |
| `useMemo` | Memoizes expensive calculated values. |
| `useCallback` | Memoizes function references. |
| `useRef` | Stores mutable value without causing re-render. Also used for DOM access. |
| Controlled component | Input value is controlled by React state. |
| Uncontrolled component | Input value is handled by DOM itself. |
| React keys | Help React identify list items efficiently. |
| API calls | Usually done inside `useEffect`. |
| Conditional rendering | Render UI based on condition using ternary, `&&`, or `if`. |
| Form handling | Use state and `onChange`. |
| Basic testing | Use Jest and React Testing Library. |
| React Fiber | React's interruptible rendering engine. |
| Stale closure | Callback captures old state. |
| Optimistic UI | Update UI before server confirms. |
| Batching | Group state updates. |
| Reconciliation | React compares old/new trees. |
| Race condition | Async result order problem. |
| React memory leaks | Happen from uncleared timers, listeners, sockets, and stale API calls. |
| Unnecessary re-renders | Happen due to bad state placement, new object/function props, overused context, and missing memoization. |
