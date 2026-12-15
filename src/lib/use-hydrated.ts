import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// true in the browser after hydration, false during SSR and the hydration pass.
// Use it before showing values that come from localStorage (cart, favourites),
// so the first client render matches the server HTML.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
