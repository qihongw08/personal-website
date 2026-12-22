"use client";

import { useEffect, useSyncExternalStore } from "react";
import { BROOKLYN_TZ, resolveDaypart, storedDaypartMode } from "@/lib/daypart";

// Ticks twice a minute; the snapshots are strings, so React only re-renders
// when the text actually changes.
const subscribeClock = (onChange: () => void) => {
  const id = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(id);
};

const brooklynTime = () =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: BROOKLYN_TZ,
    hour: "numeric",
    minute: "2-digit",
  })
    .format(new Date())
    .toLowerCase();

function relative(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Time-based text renders only on the client (server snapshot null), so
// the static HTML never disagrees with the visitor's clock.
export function BrooklynTime() {
  const time = useSyncExternalStore(subscribeClock, brooklynTime, () => null);
  return <span suppressHydrationWarning>{time ?? "—"}</span>;
}

export function RelativeTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(subscribeClock, () => relative(iso), () => null);
  return <time dateTime={iso}>{text ?? ""}</time>;
}

// Keeps the backdrop tint on Brooklyn's clock while the page stays open
// (only when the visitor hasn't pinned a tint).
export function DaypartSync() {
  useEffect(() => {
    const id = window.setInterval(() => {
      if (storedDaypartMode() !== "auto") return;
      const next = resolveDaypart("auto");
      if (document.documentElement.dataset.daypart !== next) {
        document.documentElement.dataset.daypart = next;
      }
    }, 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);
  return null;
}
