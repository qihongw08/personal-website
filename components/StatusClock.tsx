"use client";

import { useEffect } from "react";
import { resolveDaypart, storedDaypartMode } from "@/lib/daypart";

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
