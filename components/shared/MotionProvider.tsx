"use client";

import { MotionConfig } from "motion/react";

// "user" drops transform animations (slides, scales) for visitors who ask for
// reduced motion while keeping the opacity fades, so reveals still read.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
