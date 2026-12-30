"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  AnimatePresence,
  Reorder,
  motion,
  useDragControls,
  type PanInfo,
} from "motion/react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import type { Media } from "@/lib/media";

type Variant = "wall" | "strip";

type Props = {
  media: Media[];
  variant: Variant;
  /** Optional cap on visible tiles before overflow badge shows. */
  maxVisible?: number;
};

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Accepts "YYYY-MM" or "YYYY-MM-DD" and renders "Sep 2025" / "Sep 14, 2025".
// Anything that doesn't match the shape passes through unchanged.
function formatDate(raw: string): string {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(raw.trim());
  if (!match) return raw;
  const [, year, monthStr, dayStr] = match;
  const monthIndex = parseInt(monthStr, 10) - 1;
  if (monthIndex < 0 || monthIndex > 11) return raw;
  const month = MONTH_NAMES[monthIndex];
  if (dayStr) return `${month} ${parseInt(dayStr, 10)}, ${year}`;
  return `${month} ${year}`;
}

// Deterministic pseudo-random drawn from the filename — same media always
// gets the same tilt, so hydration matches and the look is stable.
function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
function tiltFor(src: string): number {
  const h = hash(src);
  const mag = 1.2 + (h % 24) / 10; // 1.2–3.5
  return h % 2 === 0 ? -mag : mag;
}

type Size = { w: number; h: number };

/**
 * Pick tile dimensions from the actual media aspect ratio.
 *   - strip: constant height, width follows aspect (nice horizontal row).
 *   - wall:  landscape / portrait / square presets so the collage still
 *            varies in shape — featured (first) tile is a beat larger.
 * Aspect is width / height; a landscape 16:9 photo is ~1.78.
 */
function sizeFromAspect(
  aspect: number,
  variant: Variant,
  featured: boolean,
  scale: number,
): Size {
  if (variant === "strip") {
    const H = Math.round(140 * scale);
    return {
      w: Math.round(Math.max(90, Math.min(240, H * aspect))),
      h: H,
    };
  }
  const shortSide = Math.round((featured ? 200 : 140) * scale);
  const longSide = Math.round((featured ? 280 : 200) * scale);
  const squareSide = Math.round((featured ? 240 : 160) * scale);
  if (aspect >= 1.1) return { w: longSide, h: shortSide }; // landscape
  if (aspect <= 0.9) return { w: shortSide, h: longSide }; // portrait
  return { w: squareSide, h: squareSide };
}

// Assume landscape until the media reports its real dimensions. Keeps
// the first-paint layout close to the final one so there's no big jump.
const DEFAULT_ASPECT = 1.3;

const subscribeNever = () => () => {};
// False during SSR and hydration, true after: gates the portal so the server
// and client trees match.
function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Video tiles attach their source only once they're near the viewport. With
// preload="none" a tile never paints a frame; loading every phone video's
// metadata up front would cost several MB before anyone scrolls here.
function LazyVideo({
  src,
  onAspect,
}: {
  src: string;
  onAspect: (aspect: number) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  return (
    <video
      ref={ref}
      src={near ? `${src}#t=0.1` : undefined}
      muted
      playsInline
      preload="metadata"
      onLoadedMetadata={(e) => {
        const v = e.currentTarget;
        if (v.videoWidth && v.videoHeight) {
          onAspect(v.videoWidth / v.videoHeight);
        }
      }}
      className="pointer-events-none h-full w-full object-cover"
    />
  );
}

type PolaroidProps = {
  item: Media;
  index: number;
  width: number;
  height: number;
  rotation: number;
  priority: boolean;
  lifted?: boolean;
  onOpen: (index: number) => void;
  onAspect: (src: string, aspect: number) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLButtonElement>) => void;
  ignoreClick?: () => boolean;
};

const Polaroid = memo(function Polaroid({
  item,
  index,
  width,
  height,
  rotation,
  priority,
  lifted = false,
  onOpen,
  onAspect,
  onPointerDown,
  ignoreClick,
}: PolaroidProps) {
  const handleClick = useCallback(() => {
    if (ignoreClick?.()) return;
    onOpen(index);
  }, [onOpen, index, ignoreClick]);
  const handleVideoAspect = useCallback(
    (aspect: number) => onAspect(item.src, aspect),
    [onAspect, item.src],
  );
  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={onPointerDown}
      // The browser's own image drag would cancel the reshuffle gesture.
      onDragStart={(e) => e.preventDefault()}
      aria-label={`Open ${item.caption ?? item.label}, ${item.type === "video" ? "video" : "photo"} ${index + 1}`}
      data-lifted={lifted || undefined}
      className="group relative flex-shrink-0 rounded-[3px] hover:z-10 focus-visible:z-10"
      style={{ width }}
    >
      {/* The tilt lives on this inner frame (via --tilt) rather than the
          button, so hover and keyboard focus can straighten it. */}
      <div
        className="flex rotate-(--tilt) flex-col p-2 pb-0 transition-[rotate,translate,scale] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:scale-[1.04] group-hover:rotate-0 group-focus-visible:rotate-0"
        style={
          {
            "--tilt": lifted ? "0deg" : `${rotation}deg`,
            background: "#faf6ee",
            borderRadius: 3,
            boxShadow: lifted
              ? "0 6px 14px rgba(26,26,46,0.16), 0 22px 44px rgba(26,26,46,0.16)"
              : "0 2px 6px rgba(26,26,46,0.10), 0 10px 24px rgba(26,26,46,0.08)",
            border: "1px solid rgba(0,0,0,0.06)",
          } as React.CSSProperties
        }
      >
        <div
          className="relative overflow-hidden transition-[height] duration-500"
          style={{ height, background: "rgba(0,0,0,0.06)" }}
        >
          {item.type === "video" ? (
            <LazyVideo src={item.src} onAspect={handleVideoAspect} />
          ) : (
            <Image
              src={item.src}
              // The button already names the photo; a filename-derived alt here
              // would contradict that name.
              alt=""
              fill
              draggable={false}
              sizes={`${width}px`}
              loading={priority ? "eager" : "lazy"}
              priority={priority}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight) {
                  onAspect(item.src, img.naturalWidth / img.naturalHeight);
                }
              }}
              className="object-cover"
            />
          )}
          {item.type === "video" && (
            <div
              aria-hidden
              className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110"
              style={{ background: "rgba(0,0,0,0.6)" }}
            >
              <Play size={9} fill="white" className="text-white" />
            </div>
          )}
        </div>
        <div
          className="flex min-h-[32px] items-center justify-center px-1 py-2 text-center"
          style={{
            fontFamily:
              "var(--font-handwritten), ui-rounded, 'Caveat', cursive",
          }}
        >
          <span
            className="line-clamp-2 text-[15px] leading-[1.1] text-[var(--ink)]"
            style={{ letterSpacing: "0.3px" }}
          >
            {item.caption}
          </span>
        </div>
      </div>
    </button>
  );
});

const randomTilt = () => {
  const mag = 1.2 + Math.random() * 2.3;
  return Math.random() < 0.5 ? -mag : mag;
};

// A strip polaroid that can be picked up and dropped elsewhere in the strip
// (mouse and pen only: on touch, a drag would fight the strip's own sideways
// scrolling, so touch keeps swipe-to-scroll and tap-to-open). Dragging near
// either end scrolls the strip.
function ReorderTile({
  value,
  scrollerRef,
  onDropped,
  polaroid,
}: {
  value: string;
  scrollerRef: React.RefObject<HTMLDivElement | null>;
  onDropped: (src: string) => void;
  polaroid: Omit<PolaroidProps, "lifted" | "onPointerDown" | "ignoreClick">;
}) {
  const controls = useDragControls();
  const [lifted, setLifted] = useState(false);
  const dragged = useRef(false);
  // A press that turned into a drag must not also open the lightbox.
  const ignoreClick = useCallback(() => dragged.current, []);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (e.button !== 0 || (e.pointerType !== "mouse" && e.pointerType !== "pen")) return;
    controls.start(e);
  };

  const onDrag = (event: PointerEvent | MouseEvent | TouchEvent) => {
    const scroller = scrollerRef.current;
    if (!scroller || !("clientX" in event)) return;
    const rect = scroller.getBoundingClientRect();
    if (event.clientX < rect.left + 56) scroller.scrollLeft -= 12;
    else if (event.clientX > rect.right - 56) scroller.scrollLeft += 12;
  };

  return (
    <Reorder.Item
      value={value}
      as="div"
      dragListener={false}
      dragControls={controls}
      onDragStart={() => {
        dragged.current = true;
        setLifted(true);
      }}
      onDrag={onDrag}
      onDragEnd={() => {
        setLifted(false);
        onDropped(value);
      }}
      whileDrag={{ scale: 1.08, zIndex: 30 }}
      className="relative flex-shrink-0"
    >
      <Polaroid
        {...polaroid}
        lifted={lifted}
        onPointerDown={onPointerDown}
        ignoreClick={ignoreClick}
      />
    </Reorder.Item>
  );
}

function StripArrow({
  dir,
  visible,
  onClick,
}: {
  dir: -1 | 1;
  visible: boolean;
  onClick: () => void;
}) {
  // Pointer-only affordance: keyboard users tab through the tiles, and the
  // browser scrolls each focused tile into view on its own.
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={onClick}
      className={`glass-tile absolute top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ink-muted)] transition-[opacity,background,border-color,box-shadow] duration-200 hover:text-[var(--brand-ink)] pointer-fine:flex ${
        dir < 0 ? "left-1" : "right-1"
      } ${
        visible
          ? "opacity-0 group-hover/strip:opacity-100"
          : "pointer-events-none opacity-0"
      }`}
    >
      {dir < 0 ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
    </button>
  );
}

const STRIP_FADE = 32;

export function MediaViewer({ media, variant, maxVisible }: Props) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  // -1 / 1 slides the next item in from the side it came from; 0 on open.
  const [direction, setDirection] = useState(0);
  const [aspects, setAspects] = useState<Record<string, number>>({});
  // Scale tile presets down on small screens. SSR uses 1; client adjusts on
  // mount + resize. The flash is cheap because tiles are flex-wrap / overflow-x.
  const [scale, setScale] = useState(1);
  const [edges, setEdges] = useState({ start: false, end: false });
  // Strip order and tilts change as visitors reshuffle; both reset on reload.
  const [order, setOrder] = useState<string[]>(() => media.map((m) => m.src));
  const [tilts, setTilts] = useState<Record<string, number>>({});
  const scrollerRef = useRef<HTMLDivElement>(null);
  const isClient = useIsClient();
  const ordered = useMemo(() => {
    if (variant !== "strip" || order.length !== media.length) return media;
    const bySrc = new Map(media.map((m) => [m.src, m]));
    const list = order.map((src) => bySrc.get(src));
    return list.every(Boolean) ? (list as Media[]) : media;
  }, [variant, order, media]);
  const onDropped = useCallback((src: string) => {
    setTilts((prev) => ({ ...prev, [src]: randomTilt() }));
  }, []);

  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setScale(w < 480 ? 0.65 : w < 768 ? 0.8 : 1);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  const onAspect = useCallback((src: string, aspect: number) => {
    setAspects((prev) =>
      Math.abs((prev[src] ?? 0) - aspect) < 0.001
        ? prev
        : { ...prev, [src]: aspect },
    );
  }, []);

  const openAt = useCallback((i: number) => {
    setDirection(0);
    setLightbox(i);
  }, []);
  const close = useCallback(() => setLightbox(null), []);
  const next = useCallback(() => {
    setDirection(1);
    setLightbox((i) => (i === null ? null : (i + 1) % media.length));
  }, [media.length]);
  const prev = useCallback(() => {
    setDirection(-1);
    setLightbox((i) =>
      i === null ? null : (i - 1 + media.length) % media.length,
    );
  }, [media.length]);

  useEffect(() => {
    if (lightbox === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      // Leave arrow keys to a focused video's own seek controls.
      if (e.target instanceof HTMLVideoElement) return;
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightbox, close, next, prev]);

  // Strips scroll sideways with the scrollbar hidden, so they signal overflow
  // with soft edge fades and (on pointer devices) arrow buttons instead.
  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const start = el.scrollLeft > 4;
    const end = el.scrollLeft < max - 4;
    setEdges((p) => (p.start === start && p.end === end ? p : { start, end }));
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || variant !== "strip") return;
    const frame = requestAnimationFrame(updateEdges);
    el.addEventListener("scroll", updateEdges, { passive: true });
    // Tiles resize as their real aspect ratios load, which changes the
    // scroll width without resizing the scroller itself.
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    Array.from(el.children).forEach((child) => ro.observe(child));
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", updateEdges);
      ro.disconnect();
    };
  }, [variant, updateEdges, media.length]);

  const scrollStrip = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * el.clientWidth * 0.8,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  if (media.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-dashed text-center font-mono text-xs text-[var(--ink-faint)]"
        style={{
          height: 120,
          background: "rgba(0,0,0,0.02)",
          borderColor: "var(--glass-border)",
        }}
      >
        [ drop files into public folder ]
      </div>
    );
  }

  const cap = maxVisible ?? media.length;
  const visible = media.slice(0, cap);
  const overflow = media.length - visible.length;

  const mask =
    variant === "strip" && (edges.start || edges.end)
      ? `linear-gradient(to right, ${edges.start ? "transparent" : "#000"}, #000 ${STRIP_FADE}px, #000 calc(100% - ${STRIP_FADE}px), ${edges.end ? "transparent" : "#000"})`
      : undefined;

  return (
    <>
      <div className="group/strip relative">
        {variant === "strip" ? (
          <Reorder.Group
            as="div"
            axis="x"
            values={order}
            onReorder={setOrder}
            ref={scrollerRef}
            className="no-scrollbar flex gap-3 overflow-x-auto py-2"
            style={{
              paddingLeft: 6,
              paddingRight: 6,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          >
            {ordered.map((m, i) => {
              const aspect = aspects[m.src] ?? DEFAULT_ASPECT;
              const { w, h } = sizeFromAspect(aspect, variant, false, scale);
              return (
                <ReorderTile
                  key={m.src}
                  value={m.src}
                  scrollerRef={scrollerRef}
                  onDropped={onDropped}
                  polaroid={{
                    item: m,
                    index: i,
                    width: w,
                    height: h,
                    rotation: tilts[m.src] ?? tiltFor(m.src),
                    priority: false,
                    onOpen: openAt,
                    onAspect,
                  }}
                />
              );
            })}
          </Reorder.Group>
        ) : (
          <div
            ref={scrollerRef}
            className="flex flex-wrap gap-3 py-2"
            style={{ paddingLeft: 6, paddingRight: 6 }}
          >
            {visible.map((m, i) => {
              const featured = i === 0;
              const aspect = aspects[m.src] ?? DEFAULT_ASPECT;
              const { w, h } = sizeFromAspect(aspect, variant, featured, scale);
              return (
                <Polaroid
                  key={m.src}
                  item={m}
                  index={i}
                  width={w}
                  height={h}
                  rotation={tiltFor(m.src)}
                  priority={featured}
                  onOpen={openAt}
                  onAspect={onAspect}
                />
              );
            })}
            {overflow > 0 && (
              <button
                type="button"
                onClick={() => openAt(cap)}
                className="flex flex-shrink-0 items-center justify-center rounded-md border font-mono text-xs text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
                style={{
                  width: Math.round(100 * scale),
                  height: Math.round(130 * scale),
                  background: "rgba(0,0,0,0.03)",
                  borderColor: "var(--glass-border)",
                  transform: "rotate(-1.5deg)",
                }}
              >
                +{overflow} more
              </button>
            )}
          </div>
        )}
        {variant === "strip" && (
          <>
            <StripArrow
              dir={-1}
              visible={edges.start}
              onClick={() => scrollStrip(-1)}
            />
            <StripArrow
              dir={1}
              visible={edges.end}
              onClick={() => scrollStrip(1)}
            />
          </>
        )}
      </div>

      {isClient &&
        createPortal(
          <AnimatePresence>
            {lightbox !== null && (
              <Lightbox
                key="lightbox"
                media={ordered}
                index={lightbox}
                direction={direction}
                onClose={close}
                onPrev={prev}
                onNext={next}
              />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 48 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -48 }),
};

const CONTROL_CLASS =
  "absolute z-20 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--glass-border)] bg-[rgba(248,247,244,0.7)] text-[var(--ink)] backdrop-blur-md transition-colors duration-200 hover:bg-[rgba(255,255,255,0.85)] hover:text-[var(--brand-ink)] sm:h-10 sm:w-10";

function Lightbox({
  media,
  index,
  direction,
  onClose,
  onPrev,
  onNext,
}: {
  media: Media[];
  index: number;
  direction: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const item = media[index];
  const multiple = media.length > 1;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Move focus into the dialog, keep Tab inside it, and hand focus back to
  // whatever opened it (the polaroid) once it closes.
  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([tabindex="-1"]), video[controls]',
        ),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const swipe = info.offset.x + info.velocity.x * 0.2;
    if (swipe < -80) onNext();
    else if (swipe > 80) onPrev();
  };

  // Warm the cache for the neighbours so arrowing through feels instant.
  const neighbours = multiple
    ? Array.from(
        new Set(
          [
            media[(index + 1) % media.length],
            media[(index - 1 + media.length) % media.length],
          ]
            .filter((m) => m.type === "image" && m.src !== item.src)
            .map((m) => m.src),
        ),
      )
    : [];

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={item.caption ?? item.label}
      className="fixed inset-0 z-[2000] flex items-center justify-center p-3 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close media viewer"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
        style={{
          background: "rgba(26,26,46,0.42)",
          backdropFilter: "blur(40px) saturate(1.25)",
          WebkitBackdropFilter: "blur(40px) saturate(1.25)",
        }}
      />

      <motion.div
        className="glass-card relative z-10 flex max-h-[85vh] max-w-[92vw] flex-col rounded-2xl p-3"
        style={{ background: "rgba(248,247,244,0.82)" }}
        initial={{ scale: 0.96, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.97, y: 8 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
      >
        <div className="overflow-hidden rounded-xl">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={item.src}
              custom={direction}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: EASE_OUT }}
              drag={multiple && item.type === "image" ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.5}
              onDragEnd={onDragEnd}
              className={
                multiple && item.type === "image"
                  ? "cursor-grab active:cursor-grabbing"
                  : undefined
              }
              style={{ touchAction: "pan-y" }}
            >
              {item.type === "video" ? (
                <video
                  src={item.src}
                  controls
                  playsInline
                  preload="metadata"
                  className="block max-h-[70vh] max-w-[84vw] object-contain"
                />
              ) : (
                <Image
                  src={item.src}
                  alt={item.label}
                  width={1600}
                  height={1200}
                  sizes="84vw"
                  priority
                  draggable={false}
                  style={{ width: "auto", height: "auto" }}
                  className="block max-h-[70vh] max-w-[84vw] select-none object-contain"
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div
          aria-live="polite"
          className="mt-3 flex items-end justify-between gap-4 px-1"
        >
          <span
            className="text-[18px] leading-tight text-[var(--ink)]"
            style={{
              fontFamily:
                "var(--font-handwritten), ui-rounded, 'Caveat', cursive",
            }}
          >
            {item.caption ?? item.label}
          </span>
          {(item.date || multiple) && (
            <div className="flex flex-shrink-0 flex-col items-end gap-0.5 leading-tight">
              {item.date && (
                <span className="font-mono text-xs text-[var(--ink-muted)]">
                  {formatDate(item.date)}
                </span>
              )}
              {multiple && (
                <span className="font-mono text-xs text-[var(--ink-faint)]">
                  {index + 1} / {media.length}
                </span>
              )}
            </div>
          )}
        </div>
      </motion.div>

      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close"
        className={`${CONTROL_CLASS} right-3 top-3 sm:right-6 sm:top-6`}
      >
        <X size={18} />
      </button>

      {multiple && (
        <>
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous"
            className={`${CONTROL_CLASS} left-2 top-1/2 -translate-y-1/2 sm:left-6`}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next"
            className={`${CONTROL_CLASS} right-2 top-1/2 -translate-y-1/2 sm:right-6`}
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {neighbours.length > 0 && (
        <div aria-hidden className="hidden">
          {neighbours.map((src) => (
            <Image
              key={src}
              src={src}
              alt=""
              width={1600}
              height={1200}
              sizes="84vw"
              loading="eager"
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}
