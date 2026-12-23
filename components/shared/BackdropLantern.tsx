"use client";

import { useEffect, useRef } from "react";
import { BackdropPainting } from "./BackdropPainting";

const SIZE = 520;
const LIGHT_WASH =
  "linear-gradient(180deg, rgba(248,247,244,0.2) 0%, rgba(248,247,244,0.06) 40%, rgba(248,247,244,0.2) 100%)";

// A lantern held over the painting: a soft circle around the cursor where
// the cream wash thins and the ink comes forward. The circle and the copy of
// the painting inside it move in opposite directions, by transform only, so
// the copy stays registered with the backdrop and nothing re-lays out.
// Fine pointers only, and off under reduced motion.
export function BackdropLantern() {
  const circleRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const circle = circleRef.current;
    const inner = innerRef.current;
    if (!fine || reduce || !circle || !inner) return;

    // Match the fixed backdrop exactly: the viewport without scrollbars.
    const size = () => {
      inner.style.width = `${document.documentElement.clientWidth}px`;
      inner.style.height = `${document.documentElement.clientHeight}px`;
    };
    size();

    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      const ox = x - SIZE / 2;
      const oy = y - SIZE / 2;
      circle.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
      inner.style.transform = `translate3d(${-ox}px, ${-oy}px, 0)`;
      circle.style.opacity = "1";
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) circle.style.opacity = "0";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", size);
    document.addEventListener("mouseout", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", size);
      document.removeEventListener("mouseout", onLeave);
    };
  }, []);

  return (
    <div
      ref={circleRef}
      className="absolute left-0 top-0 overflow-hidden rounded-full opacity-0 transition-opacity duration-500"
      style={{
        width: SIZE,
        height: SIZE,
        maskImage: "radial-gradient(closest-side, #000 30%, transparent 100%)",
        WebkitMaskImage:
          "radial-gradient(closest-side, #000 30%, transparent 100%)",
      }}
    >
      <div ref={innerRef} className="absolute left-0 top-0">
        <BackdropPainting />
        <div className="absolute inset-0" style={{ background: LIGHT_WASH }} />
      </div>
    </div>
  );
}
