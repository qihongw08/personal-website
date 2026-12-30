"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Menu, Search, X } from "lucide-react";
import { chapters, getChapter, type ChapterId } from "@/content/chapters";
import { OPEN_PALETTE_EVENT } from "@/components/CommandPalette";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

// Where each chapter starts, as a percentage of the page's scroll range.
type Tick = { id: ChapterId; pct: number };

const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
const subscribeNever = () => () => {};
// ⌘K on Apple platforms, Ctrl K elsewhere; ⌘K during SSR and hydration.
const useShortcutLabel = () =>
  useSyncExternalStore(
    subscribeNever,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => "⌘K",
  );

const sameTicks = (a: Tick[], b: Tick[]) =>
  a.length === b.length && a.every((t, i) => t.id === b[i].id && t.pct === b[i].pct);

export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<ChapterId>("home");
  const [ticks, setTicks] = useState<Tick[]>([]);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const shortcut = useShortcutLabel();

  // Sections are looked up on every pass rather than once at mount: Projects
  // and Hobbies stream in behind Suspense, so they may not exist yet when the
  // nav hydrates. A section is active once its top crosses 35% of the
  // viewport; at the very bottom the last section wins even if it's short.
  // The same pass places the ruler's chapter ticks.
  useEffect(() => {
    let frame = 0;
    const cssFill = CSS.supports("animation-timeline: scroll()");
    const update = () => {
      frame = 0;
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      setScrolled(window.scrollY > 50);
      const atBottom = window.scrollY >= max - 2;
      const probe = window.innerHeight * 0.35;
      let current: ChapterId = chapters[0].id;
      const next: Tick[] = [];
      for (const c of chapters) {
        const el = document.getElementById(c.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (atBottom || top <= probe) current = c.id;
        const pct = Math.min(1, Math.max(0, (top + window.scrollY) / max));
        next.push({ id: c.id, pct: Math.round(pct * 1000) / 10 });
      }
      setActive(current);
      setTicks((prev) => (sameTicks(prev, next) ? prev : next));
      if (!cssFill && fillRef.current) {
        fillRef.current.style.transform = `scaleX(${Math.min(1, window.scrollY / max)})`;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // While the drawer is open: lock body scroll, move focus into the menu,
  // close on Escape, and close if the viewport grows past the md breakpoint
  // (the drawer is md:hidden, so it would otherwise leave scroll locked).
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstLinkRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const onBreakpoint = () => {
      if (desktop.matches) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onBreakpoint);
    };
  }, [open]);

  const raised = scrolled || open;
  const surfaceStyle = {
    background: raised ? "rgba(248,247,244,0.9)" : "transparent",
    backdropFilter: raised ? "blur(12px)" : "none",
    WebkitBackdropFilter: raised ? "blur(12px)" : "none",
    borderBottom: raised
      ? "1px solid var(--glass-border)"
      : "1px solid transparent",
    boxShadow: raised ? "inset 0 1px 0 var(--glass-highlight)" : "none",
  } as const;

  // The drawer and scrim render beside the nav, not inside it: the nav's own
  // backdrop-filter would make it the drawer's backdrop root (no page blur, so
  // the hero bled through) and the containing block for the "fixed" scrim
  // (pinning it to the 64px bar, so it never showed).
  return (
    <>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 top-0 z-[1000] flex h-16 items-center justify-between px-5 transition-[background-color,border-color] duration-300 sm:px-6 md:px-10"
        style={surfaceStyle}
      >
        <a
          href="#home"
          aria-label="Back to top"
          onClick={() => setOpen(false)}
          className="nav-logo -ml-1 flex h-11 w-11 items-center justify-center rounded-lg"
        >
          <Image
            src="/logos/logo.png"
            alt=""
            width={40}
            height={40}
            priority
            className="h-10 w-10 object-contain"
          />
        </a>

        <div className="hidden items-center gap-5 md:flex lg:gap-7">
        <ul className="flex gap-5 lg:gap-7">
          {chapters.map((c) => {
            const isActive = active === c.id;
            return (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative flex items-baseline gap-1.5 py-2 text-[13px] uppercase tracking-[1.5px] transition-colors duration-300 hover:text-[var(--brand-ink)] ${
                    isActive ? "text-[var(--brand-ink)]" : "text-[var(--ink-muted)]"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`font-cjk hidden text-xs tracking-normal transition-opacity duration-300 lg:inline ${
                      isActive ? "opacity-100" : "opacity-80"
                    }`}
                  >
                    {c.numeral}
                  </span>
                  {/* The invisible bold copy reserves the active width, so
                      the row doesn't shift when the weight changes. */}
                  <span className="grid">
                    <span
                      aria-hidden
                      className="invisible col-start-1 row-start-1 font-semibold"
                    >
                      {c.nav}
                    </span>
                    <span
                      className={`col-start-1 row-start-1 text-center ${
                        isActive ? "font-semibold" : "font-normal"
                      }`}
                    >
                      {c.nav}
                    </span>
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                      style={{
                        background:
                          "linear-gradient(90deg, var(--brand) 0%, var(--brand) 35%, rgba(8,145,178,0.15) 100%)",
                      }}
                      transition={{ duration: 0.35, ease: EASE_OUT }}
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={openPalette}
          aria-label={`${shortcut}: open command palette`}
          className="rounded-md border border-[rgba(26,26,46,0.14)] px-2 py-1 font-mono text-xs tracking-normal text-[var(--ink-faint)] transition-colors duration-200 hover:border-[var(--glass-border-hover)] hover:text-[var(--brand-ink)]"
        >
          {shortcut}
        </button>
        </div>

        <button
          ref={toggleRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:text-[var(--brand-ink)] md:hidden"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={open ? "close" : "open"}
              initial={{ opacity: 0, rotate: -45 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: 45 }}
              transition={{ duration: 0.15 }}
              className="flex"
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </motion.span>
          </AnimatePresence>
        </button>

        {/* Scroll ruler: progress along the handscroll, with a tick where
            each chapter begins. Ticks jump to their chapter on md+; keyboard
            users have the links above. */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 -bottom-px h-3 transition-opacity duration-300 ${
            raised ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            ref={fillRef}
            className="ruler-fill absolute inset-x-0 bottom-0 h-[2px] origin-left"
            style={{
              background:
                "linear-gradient(90deg, rgba(8,145,178,0.25), var(--brand))",
            }}
          />
          {ticks.map((t) => {
            const c = getChapter(t.id);
            const isActive = t.id === active;
            return (
              <a
                key={t.id}
                href={`#${t.id}`}
                tabIndex={-1}
                title={`${c.numeral} ${c.nav}`}
                className="absolute bottom-0 flex h-3 w-4 -translate-x-1/2 items-end justify-center md:pointer-events-auto"
                style={{ left: `${t.pct}%` }}
              >
                <span
                  className={`block w-px transition-[height,background-color] duration-300 ${
                    isActive
                      ? "h-2.5 bg-[var(--brand)]"
                      : "h-1.5 bg-[rgba(26,26,46,0.3)]"
                  }`}
                />
              </a>
            );
          })}
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              key="scrim"
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-x-0 bottom-0 top-16 z-[998] cursor-default md:hidden"
              style={{ background: "rgba(26,26,46,0.18)" }}
            />
            <motion.nav
              key="drawer"
              id="mobile-menu"
              aria-label="Sections"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="fixed inset-x-0 top-16 z-[999] px-5 pt-2 pb-6 sm:px-6 md:hidden"
              style={{
                background: "rgba(248,247,244,0.96)",
                backdropFilter: "blur(16px) saturate(1.4)",
                WebkitBackdropFilter: "blur(16px) saturate(1.4)",
                borderBottom: "1px solid var(--glass-border)",
                boxShadow: "0 16px 32px rgba(26,26,46,0.08)",
              }}
            >
              {/* A table of contents: label, dotted leader, chapter numeral. */}
              <ul className="flex flex-col">
                {chapters.map((c, i) => {
                  const isActive = active === c.id;
                  return (
                    <motion.li
                      key={c.id}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: 0.03 * i,
                        ease: EASE_OUT,
                      }}
                    >
                      <a
                        ref={i === 0 ? firstLinkRef : undefined}
                        href={`#${c.id}`}
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => setOpen(false)}
                        className={`flex h-12 items-baseline gap-3 pt-3.5 text-[15px] uppercase tracking-[1.5px] transition-colors active:text-[var(--brand-ink)] ${
                          isActive
                            ? "font-semibold text-[var(--brand-ink)]"
                            : "font-normal text-[var(--ink-muted)]"
                        }`}
                      >
                        <span>{c.nav}</span>
                        <span
                          aria-hidden
                          className={`flex-1 border-b border-dotted ${
                            isActive
                              ? "border-[rgba(8,145,178,0.45)]"
                              : "border-[rgba(26,26,46,0.22)]"
                          }`}
                        />
                        <span
                          aria-hidden
                          className="font-cjk text-[15px] tracking-normal"
                        >
                          {c.numeral}
                        </span>
                      </a>
                    </motion.li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openPalette();
                }}
                className="mt-3 flex h-11 w-full items-center gap-2 rounded-lg border border-[rgba(26,26,46,0.1)] px-3 font-mono text-[13px] text-[var(--ink-faint)] transition-colors active:text-[var(--brand-ink)]"
              >
                <Search size={14} aria-hidden />
                Search &amp; commands
              </button>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
