import { useSyncExternalStore } from "react";

// The page-wide "pause animations" switch (WCAG 2.2.2). CSS loops read
// html[data-motion]; JS loops read the hook.
const listeners = new Set<() => void>();
let paused = false;

export function setMotionPaused(next: boolean) {
  paused = next;
  if (next) document.documentElement.dataset.motion = "paused";
  else delete document.documentElement.dataset.motion;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useMotionPaused(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => paused,
    () => false,
  );
}
