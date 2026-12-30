"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { profile } from "@/content/profile";

const BLOCK_MARGIN = 3;
const WEEKS = 53;
const MIN_BLOCK = 10;
const MAX_BLOCK = 14;

// Month labels, padding and the count/legend footer around the 7 rows.
const calendarHeight = (block: number) => 7 * (block + BLOCK_MARGIN) + 43;

const GitHubCalendar = dynamic(
  () => import("react-github-calendar").then((m) => m.GitHubCalendar),
  {
    ssr: false,
    loading: () => (
      <div
        className="w-full animate-pulse rounded-md bg-[var(--glass-bg)]"
        style={{ height: calendarHeight(11) }}
        aria-hidden
      />
    ),
  },
);

export function CommitGraph() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [block, setBlock] = useState(11);

  // Size the squares so a year fills the card. Below the minimum (phones) the
  // calendar scrolls sideways instead.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const fit = Math.floor((width + BLOCK_MARGIN) / WEEKS) - BLOCK_MARGIN;
      setBlock(Math.max(MIN_BLOCK, Math.min(MAX_BLOCK, fit)));
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // When the calendar overflows, start it at the most recent weeks rather
  // than last January. Re-pins only when the content width changes, so it
  // never fights a visitor who has scrolled it.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let lastWidth = 0;
    const pin = () => {
      const scroller = wrap.querySelector<HTMLElement>(
        ".react-activity-calendar__scroll-container",
      );
      if (!scroller || scroller.scrollWidth === lastWidth) return;
      lastWidth = scroller.scrollWidth;
      scroller.scrollLeft = scroller.scrollWidth;
    };
    const mo = new MutationObserver(pin);
    mo.observe(wrap, { childList: true, subtree: true });
    pin();
    return () => mo.disconnect();
  }, []);

  return (
    <div className="glass-card rounded-xl px-6 py-5">
      <div className="mb-4 flex items-center justify-between">
        <a
          href={profile.socials.github.url}
          target="_blank"
          rel="noopener noreferrer"
          className="-my-1 py-1 font-mono text-xs text-[var(--ink-faint)] transition-colors hover:text-[var(--brand-ink)]"
        >
          github.com/{profile.socials.github.handle}
        </a>
      </div>
      <div ref={wrapRef} style={{ minHeight: calendarHeight(block) }}>
        <GitHubCalendar
          username={profile.socials.github.handle}
          colorScheme="light"
          blockSize={block}
          blockMargin={BLOCK_MARGIN}
          blockRadius={2}
          fontSize={12}
          theme={{
            light: [
              "rgba(0,0,0,0.04)",
              "#a7e8c9",
              "#4dceaa",
              "#1cb389",
              "#0a8562",
            ],
          }}
        />
      </div>
    </div>
  );
}
