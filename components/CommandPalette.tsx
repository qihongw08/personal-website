"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Clock,
  Copy,
  ExternalLink,
  FolderGit2,
  Moon,
  Search,
  Sun,
  Sunrise,
  Sunset,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { chapters } from "@/content/chapters";
import { profile } from "@/content/profile";
import { projectLink, projects } from "@/content/projects";
import { setDaypartMode, storedDaypartMode, type DaypartMode } from "@/lib/daypart";

export const OPEN_PALETTE_EVENT = "palette:open";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const COPIED_MS = 700;

type Group = "Chapters" | "Projects" | "Links" | "Theme";
type Item = {
  id: string;
  group: Group;
  label: string;
  hint?: string;
  keywords?: string;
  icon: LucideIcon;
  // "copied" keeps the palette open a beat to show the confirmation.
  run: (origin: { x: number; y: number }) => void | "copied";
};

const THEME_ICONS: Record<DaypartMode, LucideIcon> = {
  auto: Clock,
  dawn: Sunrise,
  day: Sun,
  dusk: Sunset,
  night: Moon,
};

const copyEmail = (): "copied" => {
  navigator.clipboard.writeText(profile.email).catch(() => {
    window.location.href = profile.socials.email.url;
  });
  return "copied";
};

const openUrl = (url: string) => {
  window.open(url, "_blank", "noopener,noreferrer");
};

function buildItems(): Item[] {
  return [
    ...chapters.map((c) => ({
      id: `chapter-${c.id}`,
      group: "Chapters" as const,
      label: c.title,
      hint: c.numeral,
      keywords: c.nav,
      icon: BookOpen,
      run: () => document.getElementById(c.id)?.scrollIntoView({ block: "start" }),
    })),
    ...projects.map((p) => ({
      id: `project-${p.name}`,
      group: "Projects" as const,
      label: p.name,
      hint: p.status,
      keywords: p.tags.join(" "),
      icon: FolderGit2,
      run: () => openUrl(projectLink(p)),
    })),
    {
      id: "link-github",
      group: "Links",
      label: "GitHub",
      hint: profile.socials.github.handle,
      icon: ExternalLink,
      run: () => openUrl(profile.socials.github.url),
    },
    {
      id: "link-linkedin",
      group: "Links",
      label: "LinkedIn",
      hint: profile.socials.linkedin.handle,
      icon: ExternalLink,
      run: () => openUrl(profile.socials.linkedin.url),
    },
    {
      id: "link-email",
      group: "Links",
      label: "Copy email",
      hint: profile.email,
      keywords: "mail contact",
      icon: Copy,
      run: copyEmail,
    },
    ...(["auto", "dawn", "day", "dusk", "night"] as const).map((mode) => ({
      id: `theme-${mode}`,
      group: "Theme" as const,
      label: mode === "auto" ? "Follow Brooklyn time" : `${mode[0].toUpperCase()}${mode.slice(1)}`,
      keywords: `theme tint ${mode}`,
      icon: THEME_ICONS[mode],
      run: (origin: { x: number; y: number }) => {
        setDaypartMode(mode, origin);
      },
    })),
  ];
}

// Built once: the runs only touch the DOM when an item is chosen.
const ITEMS = buildItems();

// Every word of the query must appear somewhere in the item's text.
function matches(item: Item, query: string): boolean {
  const haystack = `${item.label} ${item.hint ?? ""} ${item.keywords ?? ""} ${item.group}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

// ⌘K / Ctrl+K anywhere (or the OPEN_PALETTE_EVENT from the nav) opens a
// searchable list of chapters, projects, links and themes.
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const [mode, setMode] = useState<DaypartMode>("auto");
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const baseId = useId();

  const visible = useMemo(() => ITEMS.filter((i) => matches(i, query)), [query]);
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const openRef = useRef(false);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    setCopied(null);
  }, []);

  // Each opening starts fresh: empty search, first result, current theme.
  const show = useCallback(() => {
    setQuery("");
    setActive(0);
    setCopied(null);
    setMode(storedDaypartMode());
    setOpen(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (openRef.current) close();
        else show();
      }
    };
    const onOpen = () => show();
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, [close, show]);

  // On open: remember the opener, focus the search, lock scroll. On close:
  // hand focus back.
  useEffect(() => {
    if (!open) return;
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      openerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // optionId is derived from a stable useId value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const choose = (item: Item | undefined) => {
    if (!item) return;
    const rect = panelRef.current?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + 24 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 3 };
    const outcome = item.run(origin);
    if (outcome === "copied") {
      setCopied(item.id);
      window.setTimeout(close, COPIED_MS);
    } else {
      close();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (visible.length ? (i + 1) % visible.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (visible.length ? (i - 1 + visible.length) % visible.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(visible[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      // Focus stays in the search; the list is driven by the arrow keys.
      e.preventDefault();
    }
  };

  const groups = (["Chapters", "Projects", "Links", "Theme"] as const)
    .map((group) => ({ group, entries: visible.flatMap((item, index) => (item.group === group ? [{ item, index }] : [])) }))
    .filter((g) => g.entries.length > 0);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[1500] flex items-start justify-center px-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close command palette"
            onClick={close}
            className="absolute inset-0 cursor-default"
            style={{ background: "rgba(26,26,46,0.26)" }}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="relative w-full max-w-[560px] overflow-hidden rounded-2xl border border-[var(--glass-border)]"
            style={{
              background: "rgba(248,247,244,0.95)",
              backdropFilter: "blur(20px) saturate(1.4)",
              WebkitBackdropFilter: "blur(20px) saturate(1.4)",
              boxShadow:
                "0 24px 64px rgba(26,26,46,0.18), inset 0 1px 0 var(--glass-highlight)",
            }}
            initial={{ scale: 0.97, y: -8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.98, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
          >
            <div className="flex items-center gap-3 border-b border-[rgba(26,26,46,0.08)] px-4">
              <Search size={16} aria-hidden className="shrink-0 text-[var(--ink-faint)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                role="combobox"
                aria-expanded="true"
                aria-controls={`${baseId}-list`}
                aria-activedescendant={visible.length ? optionId(active) : undefined}
                aria-autocomplete="list"
                aria-label="Search chapters, projects and actions"
                placeholder="Jump to a chapter, project or action…"
                autoComplete="off"
                spellCheck={false}
                className="h-12 min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)] md:text-[15px]"
              />
              <kbd className="hidden shrink-0 rounded border border-[rgba(26,26,46,0.12)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-faint)] sm:block">
                esc
              </kbd>
            </div>

            <div
              id={`${baseId}-list`}
              role="listbox"
              aria-label="Results"
              className="max-h-[52vh] overflow-y-auto p-2"
            >
              {groups.length === 0 && (
                <div className="px-3 py-8 text-center font-mono text-[11px] text-[var(--ink-faint)]">
                  nothing matches “{query}”
                </div>
              )}
              {groups.map(({ group, entries }) => (
                <div key={group} role="group" aria-label={group}>
                  <div
                    aria-hidden
                    className="px-3 pt-3 pb-1.5 font-mono text-[10px] uppercase tracking-[1.5px] text-[var(--ink-faint)]"
                  >
                    {group}
                  </div>
                  {entries.map(({ item, index }) => {
                    const isActive = index === active;
                    const isCurrentTheme = item.id === `theme-${mode}`;
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.id}
                        id={optionId(index)}
                        role="option"
                        aria-selected={isActive}
                        onMouseMove={() => setActive(index)}
                        onClick={() => choose(item)}
                        className={`flex h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-[14px] transition-colors duration-150 ${
                          isActive
                            ? "bg-[rgba(8,145,178,0.1)] text-[var(--ink)]"
                            : "text-[var(--ink-muted)]"
                        }`}
                      >
                        <Icon
                          size={15}
                          aria-hidden
                          className={isActive ? "text-[var(--brand)]" : "text-[var(--ink-faint)]"}
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {copied === item.id ? "Copied" : item.label}
                        </span>
                        {(item.hint || isCurrentTheme) && (
                          <span
                            className={`shrink-0 truncate text-[11px] ${
                              item.group === "Chapters"
                                ? "font-cjk text-[13px] text-[var(--ink-faint)]"
                                : "font-mono text-[var(--ink-faint)]"
                            }`}
                          >
                            {isCurrentTheme ? "current" : item.hint}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div
              aria-hidden
              className="flex items-center gap-4 border-t border-[rgba(26,26,46,0.08)] px-4 py-2 font-mono text-[10px] text-[var(--ink-faint)]"
            >
              <span>↑↓ move</span>
              <span>↵ open</span>
              <span>esc close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
