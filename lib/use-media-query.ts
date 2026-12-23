import { useCallback, useSyncExternalStore } from "react";

export const MOBILE_QUERY =
  "(max-width: 768px), (hover: none) and (pointer: coarse)";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// One MediaQueryList per query: the snapshot is read on every render of a
// subscriber, and creating a new list each time showed up in CPU profiles.
const lists = new Map<string, MediaQueryList>();
function mediaQueryList(query: string): MediaQueryList {
  let list = lists.get(query);
  if (!list) {
    list = window.matchMedia(query);
    lists.set(query, list);
  }
  return list;
}

// False on the server and during hydration, then the live value: no
// hydration mismatch, and no extra effect-driven render.
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = mediaQueryList(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => mediaQueryList(query).matches,
    () => false,
  );
}
