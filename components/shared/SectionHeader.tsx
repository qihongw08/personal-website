"use client";

import { useEffect, useId, useRef, useState } from "react";
import { HanziChar } from "@/components/hero/HanziChar";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { getChapter, type ChapterId } from "@/content/chapters";

const BLEED_MS = 900;
const BLEED_MAX = 26;

type Phase = "waiting" | "bleeding" | "settled";

// A chapter of the scroll: its numeral and title. On first view the numeral is
// written stroke by stroke and the title soaks in like ink on rice paper.
export function SectionHeader({ chapter: id }: { chapter: ChapterId }) {
  const chapter = getChapter(id);
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const displaceRef = useRef<SVGFEDisplacementMapElement>(null);
  const filterId = `ink-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const reduceMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const [phase, setPhase] = useState<Phase>("waiting");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const reduce = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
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
    <div ref={rootRef} className="relative mb-8 flex items-center gap-4 md:mb-12 md:gap-5">
      {/* The box holds its space until the numeral is written into it. */}
      <div
        aria-hidden
        className="h-[1em] w-[1em] shrink-0 text-[56px] leading-none text-[var(--ink)] md:text-[84px]"
      >
        {started && <HanziChar char={chapter.numeral} animate={!reduceMotion} />}
      </div>
      <div className="min-w-0">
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
