"use client";

import { useEffect, useRef, useState } from "react";
import { MOBILE_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { Terminal } from "./Terminal";

export function Hero() {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const [orbsActive, setOrbsActive] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);

  // Pause the floating-orb keyframe animations whenever the hero is offscreen.
  // The orbs need no filter: blur — their radial gradients already fade to
  // transparent, so a blur only added a large offscreen buffer per orb.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setOrbsActive(entry.isIntersecting),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-clip px-5 sm:px-6 md:px-10"
    >
      <div
        aria-hidden
        className="ambient-motion pointer-events-none absolute h-[300px] w-[300px] rounded-full"
        style={{
          top: "15%",
          left: "10%",
          background: "radial-gradient(circle, rgba(8,145,178,0.08), transparent 70%)",
          animationName: isMobile ? "none" : "floatOrb",
          animationDuration: "8s",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationPlayState: orbsActive ? "running" : "paused",
        }}
      />
      <div
        aria-hidden
        className="ambient-motion pointer-events-none absolute h-[400px] w-[400px] rounded-full"
        style={{
          bottom: "20%",
          right: "10%",
          background: "radial-gradient(circle, rgba(124,58,237,0.06), transparent 70%)",
          animationName: isMobile ? "none" : "floatOrb",
          animationDuration: "10s",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDirection: "reverse",
          animationPlayState: orbsActive ? "running" : "paused",
        }}
      />

      <div
        className="relative z-10 w-full"
        style={{ animation: "riseIn 1s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both" }}
      >
        {/* Its own wrapper: riseIn already owns the outer transform. */}
        <div className="hero-recede">
          <Terminal />
        </div>
      </div>

      <a
        href="#about"
        aria-label="Scroll to about section"
        className="group absolute bottom-6 flex flex-col items-center gap-2 rounded-lg px-6 py-3 sm:bottom-10"
        style={{ animation: "fadeIn 1.5s ease 0.6s both" }}
      >
        <span className="text-xs uppercase tracking-[3px] text-[var(--ink-faint)] transition-colors duration-300 group-hover:text-[var(--brand-ink)]">
          Scroll
        </span>
        <span
          aria-hidden
          className="h-[30px] w-[2px] origin-top opacity-60 transition-transform duration-300 ease-out group-hover:scale-y-125"
          style={{
            background:
              "linear-gradient(to bottom, var(--ink-faint), transparent)",
          }}
        />
      </a>
    </section>
  );
}
