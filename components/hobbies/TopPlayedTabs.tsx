"use client";

import { useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Music } from "lucide-react";
import type { TopSong } from "@/lib/kugou";

const TABS = ["en", "cn"] as const;
type Tab = (typeof TABS)[number];

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function TopPlayedTabs({
  enSongs,
  cnSongs,
}: {
  enSongs: TopSong[];
  cnSongs: TopSong[];
}) {
  const [tab, setTab] = useState<Tab>("en");
  const songs = tab === "en" ? enSongs : cnSongs;
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const tabId = (t: Tab) => `${baseId}-tab-${t}`;
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  // WAI-ARIA tabs: one tab stop for the group, arrows/Home/End move between
  // tabs and select as they go.
  const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.indexOf(tab);
    let nextTab: Tab | null = null;
    if (e.key === "ArrowRight") nextTab = TABS[(i + 1) % TABS.length];
    else if (e.key === "ArrowLeft")
      nextTab = TABS[(i - 1 + TABS.length) % TABS.length];
    else if (e.key === "Home") nextTab = TABS[0];
    else if (e.key === "End") nextTab = TABS[TABS.length - 1];
    if (!nextTab) return;
    e.preventDefault();
    setTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  return (
    <div className="glass-card col-span-full overflow-hidden rounded-xl">
      <div className="flex items-center justify-between px-6 pt-4 pb-1">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] tracking-[1.5px] text-[var(--ink-faint)]">
            TOP PLAYED
          </span>
          <div className="flex items-center gap-1">
            <div
              aria-hidden
              className="h-1.5 w-1.5 animate-pulse rounded-full"
              style={{
                background: "var(--brand)",
                boxShadow: "0 0 8px rgba(8,145,178,0.4)",
              }}
            />
            <span className="font-mono text-[10px] tracking-[1px] text-[var(--brand)]">
              LIVE
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            role="tablist"
            aria-label="Language"
            className="glass-tile flex items-center rounded-md p-0.5"
          >
            {TABS.map((t) => {
              const active = tab === t;
              return (
                <button
                  key={t}
                  ref={(el) => {
                    tabRefs.current[t] = el;
                  }}
                  id={tabId(t)}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={panelId}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setTab(t)}
                  onKeyDown={onTabKeyDown}
                  className={`relative rounded px-2.5 py-1 font-mono text-[10px] tracking-[1px] transition-colors duration-200 after:absolute after:-inset-y-2 after:inset-x-0 after:content-[''] ${
                    active
                      ? "text-[var(--brand)]"
                      : "text-[var(--ink-faint)] hover:text-[var(--ink-muted)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={`${baseId}-pill`}
                      aria-hidden
                      className="absolute inset-0 rounded bg-[rgba(8,145,178,0.15)]"
                      transition={{ duration: 0.3, ease: EASE_OUT }}
                    />
                  )}
                  <span className="relative">{t.toUpperCase()}</span>
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[10px] text-[var(--ink-faint)]">
            kugou.com
          </span>
        </div>
      </div>
      <div role="tabpanel" id={panelId} aria-labelledby={tabId(tab)}>
        <AnimatePresence mode="wait" initial={false}>
          {songs.length === 0 ? (
            <motion.div
              key={`${tab}-empty`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="px-6 py-10 text-center font-mono text-[10px] tracking-[1px] text-[var(--ink-faint)]"
            >
              NO TRACKS
            </motion.div>
          ) : (
            <motion.ol
              key={tab}
              initial="hidden"
              animate="shown"
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              variants={{
                hidden: {},
                shown: { transition: { staggerChildren: 0.035 } },
              }}
              className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
            >
              {songs.map((song, i) => (
                // Opacity only: an animated transform would leave an inline
                // `transform` that overrides the glass-tile hover lift.
                <motion.li
                  key={song.hash || `${song.title}-${i}`}
                  variants={{
                    hidden: { opacity: 0 },
                    shown: {
                      opacity: 1,
                      transition: { duration: 0.3, ease: EASE_OUT },
                    },
                  }}
                  className="glass-tile flex items-center gap-3 rounded-lg p-2.5 lg:flex-col lg:items-stretch lg:gap-2 lg:p-3"
                >
                  <div className="relative aspect-square w-12 shrink-0 overflow-hidden rounded-md bg-[rgba(8,145,178,0.06)] lg:w-full">
                    {song.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={song.imageUrl}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Music
                          size={18}
                          className="text-[var(--brand)] opacity-60"
                        />
                      </div>
                    )}
                    <div className="absolute top-1 left-1 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                      {String(i + 1).padStart(2, "0")}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 lg:flex-initial">
                    <div
                      className="truncate font-display text-[13px] font-semibold text-[var(--ink)]"
                      title={song.title}
                    >
                      {song.title}
                    </div>
                    <div
                      className="truncate text-[11px] text-[var(--ink-muted)]"
                      title={song.artist}
                    >
                      {song.artist}
                    </div>
                    {song.playCount != null && (
                      <div className="mt-0.5 font-mono text-[10px] tracking-[0.5px] text-[var(--ink-faint)]">
                        {song.playCount.toLocaleString()} plays
                      </div>
                    )}
                  </div>
                </motion.li>
              ))}
            </motion.ol>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
