"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";

const NAV_SECTIONS = [
  "Home",
  "About",
  "Career",
  "Projects",
  "Hobbies",
  "Friends",
] as const;

type Section = (typeof NAV_SECTIONS)[number];

const hrefOf = (s: Section) => `#${s.toLowerCase()}`;

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<Section>("Home");
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  // Sections are looked up on every pass rather than once at mount: Projects
  // and Hobbies stream in behind Suspense, so they may not exist yet when the
  // nav hydrates. A section is active once its top crosses 35% of the
  // viewport; at the very bottom the last section wins even if it's short.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 50);
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      const probe = window.innerHeight * 0.35;
      let current: Section = NAV_SECTIONS[0];
      for (const s of NAV_SECTIONS) {
        const el = document.getElementById(s.toLowerCase());
        if (el && (atBottom || el.getBoundingClientRect().top <= probe)) {
          current = s;
        }
      }
      setActive(current);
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
    background: raised ? "rgba(248,247,244,0.62)" : "transparent",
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
          className="-ml-1 flex h-11 w-11 items-center justify-center rounded-lg transition-transform duration-300 ease-out hover:-rotate-6"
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

        <ul className="hidden md:flex md:gap-8">
          {NAV_SECTIONS.map((s) => {
            const isActive = active === s;
            return (
              <li key={s}>
                <a
                  href={hrefOf(s)}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative block py-2 text-[13px] uppercase tracking-[1.5px] transition-colors duration-300 hover:text-[var(--brand)] ${
                    isActive ? "text-[var(--brand)]" : "text-[var(--ink-muted)]"
                  }`}
                >
                  {/* The invisible bold copy reserves the active width, so
                      the row doesn't shift when the weight changes. */}
                  <span className="grid">
                    <span
                      aria-hidden
                      className="invisible col-start-1 row-start-1 font-semibold"
                    >
                      {s}
                    </span>
                    <span
                      className={`col-start-1 row-start-1 text-center ${
                        isActive ? "font-semibold" : "font-normal"
                      }`}
                    >
                      {s}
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
          ref={toggleRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:text-[var(--brand)] md:hidden"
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
                background: "rgba(248,247,244,0.9)",
                backdropFilter: "blur(16px) saturate(1.4)",
                WebkitBackdropFilter: "blur(16px) saturate(1.4)",
                borderBottom: "1px solid var(--glass-border)",
                boxShadow: "0 16px 32px rgba(26,26,46,0.08)",
              }}
            >
              <ul className="flex flex-col">
                {NAV_SECTIONS.map((s, i) => {
                  const isActive = active === s;
                  return (
                    <motion.li
                      key={s}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: 0.03 * i,
                        ease: EASE_OUT,
                      }}
                      className="border-b border-[var(--glass-border)] last:border-b-0"
                    >
                      <a
                        ref={i === 0 ? firstLinkRef : undefined}
                        href={hrefOf(s)}
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => setOpen(false)}
                        className={`flex h-12 items-center justify-between text-[15px] uppercase tracking-[1.5px] transition-colors active:text-[var(--brand)] ${
                          isActive
                            ? "font-semibold text-[var(--brand)]"
                            : "font-normal text-[var(--ink-muted)]"
                        }`}
                      >
                        <span>{s}</span>
                        {isActive && (
                          <span
                            aria-hidden
                            className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]"
                          />
                        )}
                      </a>
                    </motion.li>
                  );
                })}
              </ul>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
