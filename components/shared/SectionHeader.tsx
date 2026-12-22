"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getChapter, type ChapterId } from "@/content/chapters";
import { Seal } from "./Seal";

const BLEED_MS = 900;
const BLEED_MAX = 26;

type Phase = "waiting" | "bleeding" | "settled";

// A chapter of the scroll: numeral, title, the seal, and a brush stroke.
// On first view the title soaks in like ink on rice paper, the stroke paints
// left to right under it, and the seal is stamped beside it.
export function SectionHeader({ chapter: id }: { chapter: ChapterId }) {
  const chapter = getChapter(id);
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const displaceRef = useRef<SVGFEDisplacementMapElement>(null);
  const filterId = `ink-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [phase, setPhase] = useState<Phase>("waiting");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setPhase(reduce ? "settled" : "bleeding");
      },
      { threshold: 0.6 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  // The title arrives displaced and soft, and the displacement relaxes to
  // zero. Once settled the filter comes off, leaving plain, crisp text.
  useEffect(() => {
    if (phase !== "bleeding") return;
    const map = displaceRef.current;
    const title = titleRef.current;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / BLEED_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      map?.setAttribute("scale", String(BLEED_MAX * (1 - eased)));
      if (title) title.style.opacity = String(Math.min(1, t * 1.8));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setPhase("settled");
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const started = phase !== "waiting";

  return (
    <div ref={rootRef} className="relative mb-8 md:mb-12">
      {/* The numeral sits on the title's baseline; the brush stroke lives in
          the title's column so it starts under the title, not the numeral. */}
      <div className="flex items-baseline gap-3 md:gap-4">
        <span
          aria-hidden
          className="font-cjk text-[clamp(16px,2vw,22px)] leading-none text-[var(--ink-faint)]"
        >
          {chapter.numeral}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-3 md:gap-4">
            <h2
              ref={titleRef}
              className="m-0 font-display font-bold leading-[1.1] text-[var(--ink)]"
              style={{
                fontSize: "clamp(32px, 5vw, 48px)",
                ...(phase === "waiting" && { opacity: 0 }),
                ...(phase === "bleeding" && {
                  opacity: 0,
                  filter: `url(#${filterId})`,
                }),
              }}
            >
              {chapter.title}
            </h2>
            <Seal
              stamped={started}
              delay={phase === "bleeding" ? 0.45 : 0}
              className="h-6 w-6 shrink-0 md:h-[30px] md:w-[30px]"
            />
          </div>
          <svg
            aria-hidden
            viewBox="0 0 96 14"
            className="brush-stroke mt-3 block h-[10px] w-[72px] md:mt-4"
            data-drawn={started}
          >
            <defs>
              <linearGradient id={`${filterId}-brush`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="var(--brand)" />
                <stop offset="40%" stopColor="var(--brand)" />
                <stop offset="100%" stopColor="rgba(8,145,178,0.15)" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#${filterId}-brush)`}
              d="M3 8.2C9 5.6 20 4.3 34 4.4C50 4.5 66 5.4 80 6.1C86 6.4 91 6.9 94 7.6C88 8.4 80 8.9 70 9.3C52 10 34 10.4 18 10.6C10 10.7 5 10.1 3 8.2Z"
            />
            <path
              fill="var(--brand)"
              opacity="0.35"
              d="M58 9.6C68 9.5 78 9.9 88 9.4C80 10.6 70 11.2 60 11C59 10.7 58.4 10.2 58 9.6Z"
            />
          </svg>
        </div>
      </div>
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id={filterId} x="-10%" y="-40%" width="120%" height="180%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves="3"
            seed="4"
            result="noise"
          />
          <feDisplacementMap
            ref={displaceRef}
            in="SourceGraphic"
            in2="noise"
            scale={BLEED_MAX}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
    </div>
  );
}
