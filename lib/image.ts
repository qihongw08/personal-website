import { getImageProps } from "next/image";

// Hosts the Next image optimizer accepts. Keep in step with
// images.remotePatterns in next.config.ts.
const OPTIMIZABLE_HOST = /\.public\.blob\.vercel-storage\.com$/;

function isOptimizable(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    return OPTIMIZABLE_HOST.test(new URL(src).hostname);
  } catch {
    return false;
  }
}

// Friend-graph avatars render at 52–72px, and the graph zooms up to 3×.
// 128 leaves headroom: it yields a 256px source.
export const GRAPH_AVATAR_PX = 128;

// An optimizer URL for a plain <img> that can't use next/image (the friend
// graph draws its avatars inside SVG and stays free of Next imports).
// `size` is the rendered CSS width; this returns the 2x candidate so avatars
// stay sharp on retina screens. Other hosts pass through unchanged.
export function optimizedSrc(src: string, size: number): string {
  if (!isOptimizable(src)) return src;
  return getImageProps({ src, alt: "", width: size, height: size }).props.src;
}
