"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { experience } from "@/content/experience";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { MOBILE_QUERY, useMediaQuery } from "@/lib/use-media-query";

// The career spine as a dry-brush stroke in a 12×1000 box: the width swells
// and thins along its length, wobbles a little, and tapers at both ends.
// Deterministic, so server and client render the same path.
const BRUSH_PATH = (() => {
  const steps = 64;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = (i / steps) * 1000;
    const taper = Math.min(1, i / 5, (steps - i) / 5);
    const half =
      taper *
      (1.2 + 0.9 * Math.abs(Math.sin(i * 0.37 + 0.6)) + 0.35 * Math.sin(i * 1.7));
    const wobble = 0.7 * Math.sin(i * 0.21 + 1.3);
    left.push(`${(6 + wobble - half).toFixed(2)} ${y.toFixed(1)}`);
    right.push(`${(6 + wobble + half).toFixed(2)} ${y.toFixed(1)}`);
  }
  return `M${left.join(" L")} L${right.reverse().join(" L")} Z`;
})();

export function Career() {
  const reduceMotion = useReducedMotion();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  // Any path that previously respected reduced-motion should also drop heavy
  // effects on mobile (backdrop blur + 3D transforms + infinite loops tank
  // phone GPUs, regardless of the user's prefers-reduced-motion setting).
  const lite = reduceMotion || isMobile;
  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 70%", "end 60%"],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  // Reveal only when the card reaches mid-screen. Negative top/bottom margins
  // shrink the effective viewport to a ~40% band centered vertically.
  const revealViewport = {
    once: true,
    margin: "-30% 0px -30% 0px",
  } as const;

  return (
    <section
      id="career"
      className="relative mx-auto max-w-[1100px] overflow-hidden px-5 pt-20 pb-16 sm:px-6 md:px-10 md:pt-[140px] md:pb-[100px]"
    >
      <SectionHeader chapter="career" />

      <div ref={timelineRef} data-dim-group className="relative">
        {/* Faint static track — always fully rendered so the line has a shape before scroll.
            On <lg viewports the spine sits 14px from the left so cards stack to its right;
            at lg+ it returns to the centerline for the alternating layout. */}
        <div
          aria-hidden
          className="absolute left-[14px] top-0 bottom-0 z-[1] w-px lg:left-1/2 lg:-translate-x-1/2"
          style={{ background: "rgba(26,26,46,0.08)" }}
        />
        {/* The brush paints down the spine as you scroll: an ink stroke that
            swells and thins, revealed top to bottom by scroll progress. */}
        <motion.div
          aria-hidden
          className="absolute left-[14px] top-0 bottom-0 z-[1] w-2 origin-top -translate-x-1/2 lg:left-1/2"
          style={{ scaleY: lite ? 1 : lineScale }}
        >
          <svg
            viewBox="0 0 12 1000"
            preserveAspectRatio="none"
            className="block h-full w-full"
          >
            <defs>
              <linearGradient id="career-brush" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--brand)" />
                <stop offset="55%" stopColor="var(--brand)" stopOpacity="0.75" />
                <stop offset="85%" stopColor="var(--brand-purple)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="var(--brand-purple)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={BRUSH_PATH} fill="url(#career-brush)" />
          </svg>
        </motion.div>

        {experience.map((exp, i) => {
          const isLeft = i % 2 === 0;
          // On <lg we use flex-col-reverse so the (DOM-order) meta column ends up
          // visually ABOVE the card — role/period reads as a header on mobile.
          // At lg+ we restore the alternating row layout.
          const rowDir = isLeft ? "lg:flex-row" : "lg:flex-row-reverse";

          return (
            <div
              key={i}
              className={`relative mb-10 flex flex-col-reverse pl-10 md:mb-14 lg:pl-0 ${rowDir}`}
              style={{ perspective: 1200 }}
            >
              <div
                className={`flex w-full justify-start lg:w-auto lg:flex-1 ${
                  isLeft
                    ? "lg:justify-end lg:pr-9"
                    : "lg:justify-start lg:pl-9"
                }`}
              >
                <div data-dim-item className="relative w-full max-w-[460px]">
                  <motion.div
                    className="glass-card glass-lift relative z-[2] rounded-xl px-7 py-6"
                    style={{
                      transformOrigin: isLeft ? "right center" : "left center",
                    }}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={revealViewport}
                    transition={{
                      duration: lite ? 0.3 : 0.9,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className="rounded font-mono text-[10px] tracking-[1px]"
                        style={{
                          padding: "2px 8px",
                          background:
                            exp.status === "Active"
                              ? "rgba(10,133,98,0.1)"
                              : exp.status === "Incoming"
                                ? "rgba(8,145,178,0.08)"
                                : "rgba(0,0,0,0.03)",
                          border: `1px solid ${
                            exp.status === "Active"
                              ? "rgba(10,133,98,0.3)"
                              : exp.status === "Incoming"
                                ? "rgba(8,145,178,0.3)"
                                : "var(--glass-border)"
                          }`,
                          color:
                            exp.status === "Active"
                              ? "#0a8562"
                              : exp.status === "Incoming"
                                ? "var(--brand)"
                                : "var(--ink-faint)",
                        }}
                      >
                        {exp.status}
                      </span>
                    </div>
                    <div className="mb-1 flex items-center gap-3">
                      {exp.logo && (
                        <div
                          className="flex h-10 shrink-0 items-center overflow-hidden rounded-lg px-2"
                          style={{
                            background: "rgba(255,255,255,0.7)",
                            border: "1px solid var(--glass-border)",
                          }}
                        >
                          {/* Logos vary in shape, so the size comes from the
                              file (0×0 + sizes, Next's pattern for unknown
                              dimensions). min-w-8 holds a square slot until
                              it loads; sizes covers the widest a logo can
                              render. */}
                          <Image
                            src={exp.logo}
                            alt=""
                            width={0}
                            height={0}
                            sizes="120px"
                            className="h-8 w-auto min-w-8 max-w-[120px] object-contain"
                          />
                        </div>
                      )}
                      <h3 className="m-0 font-display text-lg font-bold text-[var(--ink)]">
                        {exp.company}
                      </h3>
                    </div>
                    <p className="my-3.5 text-[13px] leading-[1.7] text-[var(--ink-muted)]">
                      {exp.description}
                    </p>
                    <ul className="flex flex-col gap-1.5">
                      {exp.bullets.map((b) => (
                        <li
                          key={b}
                          className="relative pl-3.5 text-xs leading-[1.7] text-[var(--ink-faint)]"
                        >
                          <span
                            aria-hidden
                            className="absolute left-0 top-[0.8em] h-[2px] w-1.5 rounded-full bg-[rgba(8,145,178,0.5)]"
                          />
                          {b}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {exp.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded border font-mono text-[10px] text-[var(--ink-muted)]"
                          style={{
                            padding: "3px 8px",
                            background: "rgba(0,0,0,0.03)",
                            borderColor: "var(--glass-border)",
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </div>

              <div
                aria-hidden
                className="absolute left-[14px] top-1/2 z-[3] -translate-x-1/2 -translate-y-1/2 lg:left-1/2"
              >
                {/* Pulsing ring — signals Active roles are still in progress */}
                {exp.status === "Active" && !lite && (
                  <span
                    className="absolute left-1/2 top-1/2 h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2"
                  >
                    <span
                      className="block h-full w-full rounded-full"
                      style={{
                        background: "#1cb389",
                        animation: "statusPing 2s ease-out infinite",
                      }}
                    />
                  </span>
                )}
                <motion.span
                  className="relative block h-[11px] w-[11px] rounded-full"
                  style={{
                    background:
                      exp.status === "Active"
                        ? "#1cb389"
                        : exp.status === "Incoming"
                          ? "transparent"
                          : "var(--ink-faint)",
                    boxShadow:
                      exp.status === "Active"
                        ? "0 0 12px rgba(28,179,137,0.45)"
                        : "none",
                    border:
                      exp.status === "Incoming"
                        ? "2px dashed var(--brand)"
                        : "2px solid var(--surface)",
                  }}
                  initial={{ opacity: 0, scale: 0 }}
                  whileInView={{ opacity: 1, scale: [0, 1.3, 1] }}
                  viewport={revealViewport}
                  transition={{
                    duration: lite ? 0.3 : 0.5,
                    delay: lite ? 0 : 0.3,
                    ease: "easeOut",
                    times: [0, 0.6, 1],
                  }}
                />
                {/* The drop's ink spreads once into the paper. */}
                {!lite && (
                  <motion.span
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{ border: "1.5px solid var(--brand)" }}
                    initial={{ opacity: 0, scale: 0.6 }}
                    whileInView={{ opacity: [0, 0.55, 0], scale: [0.6, 2.8] }}
                    viewport={revealViewport}
                    transition={{
                      duration: 0.9,
                      delay: 0.4,
                      ease: [0.16, 1, 0.3, 1],
                      times: [0, 0.2, 1],
                    }}
                  />
                )}
              </div>

              <motion.div
                className={`z-[2] mb-2 flex w-full flex-col justify-center text-left lg:mb-0 lg:w-auto lg:flex-1 ${
                  isLeft
                    ? "lg:pl-9 lg:text-left"
                    : "lg:pr-9 lg:text-right"
                }`}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={revealViewport}
                transition={{
                  duration: lite ? 0.3 : 0.7,
                  delay: lite ? 0 : 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <div className="text-sm font-medium text-[var(--brand)]">
                  {exp.role}
                </div>
                <div className="mt-1 font-mono text-[13px] text-[var(--ink-faint)]">
                  {exp.period}
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
