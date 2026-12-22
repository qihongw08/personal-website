"use client";

import { motion } from "motion/react";

// The 其鸿 seal (public/seal-qihong.svg, built by scripts/build-seal.ts).
// `stamped` presses it into place once: it comes down large and tilted,
// overshoots the paper a touch, and settles.
export function Seal({
  stamped,
  delay = 0,
  className,
}: {
  stamped: boolean;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.img
      src="/seal-qihong.svg"
      alt=""
      aria-hidden
      draggable={false}
      width={30}
      height={30}
      className={className}
      initial={{ opacity: 0, scale: 1.6, rotate: -14 }}
      animate={
        stamped
          ? { opacity: [0, 1, 1], scale: [1.6, 0.92, 1], rotate: [-14, -3, -4] }
          : undefined
      }
      transition={{ duration: 0.34, times: [0, 0.68, 1], ease: "easeOut", delay }}
    />
  );
}
