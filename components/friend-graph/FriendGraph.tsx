"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  computeGraph,
  convexHull,
  nodeCenter,
  nodeEdgeTowards,
  splitHeadline,
} from "./layout";
import type {
  FriendGraphNode,
  FriendGraphProps,
  FriendNode,
  GraphNode,
  RootGraphNode,
  Vec,
} from "./types";

// Scoped keyframes live here (not in a global stylesheet) so the component
// stays drop-in portable.
const FRIEND_GRAPH_CSS = `
@keyframes fg-ripple {
  0% { transform: scale(1); opacity: 0; }
  20% { opacity: 0.35; }
  100% { transform: scale(var(--fg-ripple-scale, 2)); opacity: 0; }
}
@keyframes fg-dash-flow {
  to { stroke-dashoffset: -12; }
}
.fg-ripple {
  transform-box: fill-box;
  transform-origin: center;
  opacity: 0;
  animation: fg-ripple 3.9s cubic-bezier(0.22, 0.61, 0.36, 1) infinite;
}
.fg-dash-flow {
  animation: fg-dash-flow 1.2s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .fg-ripple, .fg-dash-flow { animation: none; }
}
`;

const TILE_RADIUS = 14;
const ROOT_RADIUS = 18;
// Prevent scale from collapsing to 0 / flipping / creating NaN; no practical
// upper bound — zoom as far in as you want.
const MIN_SCALE = 0.05;
const DRAG_THRESHOLD = 4; // px of screen movement before a mouse pointerdown becomes a drag
const TOUCH_DRAG_THRESHOLD = 10; // fingers wobble more on a tap — wider dead-zone keeps taps from registering as drags

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// The root accent is a CSS variable, so a hex alpha suffix would be invalid.
const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

const TILE_BORDER_COLOR =
  "var(--graph-tile-border, rgba(255,255,255,0.85))";

const glassStyle: React.CSSProperties = {
  background:
    "var(--graph-tile-bg, linear-gradient(150deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.3) 55%, rgba(255,255,255,0.45) 100%))",
  border: `1px solid ${TILE_BORDER_COLOR}`,
  boxShadow:
    "0 10px 26px rgba(26,26,46,0.14), 0 1px 4px rgba(26,26,46,0.08), inset 0 1px 0 rgba(255,255,255,0.9)",
};

function Avatar({
  name,
  photo,
  size,
  accent,
}: {
  name: string;
  photo?: string;
  size: number;
  accent: string;
}) {
  // Remote photos can die after the fact (LinkedIn's signed CDN URLs
  // expire), so a failed load falls back to initials instead of a broken
  // image. Keyed by URL so a fresh URL gets another try.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showPhoto = photo !== undefined && photo !== "" && failedSrc !== photo;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        overflow: "hidden",
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: tint(accent, 10),
        border: `1px solid ${tint(accent, 20)}`,
        fontFamily: "var(--font-mono, ui-monospace), monospace",
        fontSize: size * 0.32,
        fontWeight: 600,
        color: accent,
      }}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          loading="lazy"
          draggable={false}
          onError={() => setFailedSrc(photo)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            pointerEvents: "none",
          }}
        />
      ) : (
        <span aria-hidden>{initialsOf(name)}</span>
      )}
    </div>
  );
}

const ARROW_DELTAS: Record<string, Vec> = {
  ArrowUp: { x: 0, y: -24 },
  ArrowDown: { x: 0, y: 24 },
  ArrowLeft: { x: -24, y: 0 },
  ArrowRight: { x: 24, y: 0 },
};

function GripHandle({
  id,
  name,
  onNudge,
  onNodePointerDown,
}: {
  id: string;
  name: string;
  onNudge: (id: string, delta: Vec) => void;
  onNodePointerDown: (e: React.PointerEvent<HTMLElement>, id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Move ${name}: drag, or use the arrow keys`}
      onKeyDown={(e) => {
        const delta = ARROW_DELTAS[e.key];
        if (!delta) return;
        e.preventDefault();
        onNudge(id, delta);
      }}
      onPointerDown={(e) => onNodePointerDown(e, id)}
      onClick={(e) => e.preventDefault()}
      onMouseEnter={(e) => {
        e.currentTarget.style.opacity = "1";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.opacity = "0.75";
      }}
      style={{
        margin: 0,
        border: 0,
        background: "transparent",
        font: "inherit",
        position: "absolute",
        // The graph is drawn at about half scale, so this lands near 24px.
        top: 0,
        right: 0,
        width: 54,
        height: 54,
        padding: "9px 12px",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "flex-end",
        borderRadius: 8,
        cursor: "grab",
        color: "var(--ink-faint, rgba(26,26,46,0.5))",
        opacity: 0.75,
        transition: "opacity 0.15s ease",
        touchAction: "none",
      }}
    >
      <svg
        width="14"
        height="20"
        viewBox="0 0 14 20"
        fill="currentColor"
        aria-hidden
      >
        <circle cx="4" cy="4" r="1.5" />
        <circle cx="10" cy="4" r="1.5" />
        <circle cx="4" cy="10" r="1.5" />
        <circle cx="10" cy="10" r="1.5" />
        <circle cx="4" cy="16" r="1.5" />
        <circle cx="10" cy="16" r="1.5" />
      </svg>
    </button>
  );
}

function FriendTile<T extends string>({
  node,
  hovered,
  engaged,
  isNarrow,
  onHover,
  onNodePointerDown,
  onNudge,
  onSuppressClick,
}: {
  node: FriendGraphNode<T>;
  hovered: boolean;
  engaged: boolean;
  isNarrow: boolean;
  onHover: (id: string | null) => void;
  onNodePointerDown: (e: React.PointerEvent<HTMLElement>, id: string) => void;
  onNudge: (id: string, delta: Vec) => void;
  onSuppressClick: (id: string) => boolean;
}) {
  const { friend, position, width, height, color } = node;
  const accent = color;

  // Outer chrome: width, glass surface, hover lift. Layout for the inner
  // link/grip layer is handled by `innerContentStyle`.
  const outerTileStyle: React.CSSProperties = {
    all: "unset",
    boxSizing: "border-box",
    width,
    minHeight: height,
    display: "flex",
    flexDirection: "column",
    // `position: relative` is needed to anchor the grip handle. It also trips
    // a WebKit/iOS bug on foreignObject children where the tile stops
    // inheriting the SVG's scale and renders at raw CSS pixels — so only
    // apply it on desktop, which is the only place a grip is rendered.
    ...(isNarrow ? null : { position: "relative" as const }),
    borderRadius: TILE_RADIUS,
    // Hover lift: only applies on pointer:fine devices because :hover
    // doesn't latch on touch. The `<foreignObject>` + transform interaction
    // would break mobile scaling, but we never enter this branch on mobile.
    transition: hovered
      ? "transform 0.2s ease, box-shadow 0.2s ease"
      : "box-shadow 0.2s ease",
    ...(hovered ? { transform: "translateY(-3px)" } : null),
    // Pre-engagement: let touch pan the page vertically. Post-engagement:
    // claim gestures (so pinch-zoom can fire on the graph). Single-finger
    // taps still navigate the link in either state.
    touchAction: engaged ? "none" : "pan-y",
    ...glassStyle,
    boxShadow: hovered
      ? `0 10px 28px ${accent}33, inset 0 1px 0 rgba(255,255,255,0.55)`
      : glassStyle.boxShadow,
    borderColor: hovered ? `${accent}66` : TILE_BORDER_COLOR,
    cursor: friend.link ? "pointer" : undefined,
  };

  // Inner clickable surface: fills the outer tile and holds the avatar /
  // name / headline content. On desktop the grip is a sibling positioned
  // on top, so anywhere outside the grip is part of the link.
  const innerContentStyle: React.CSSProperties = {
    margin: 0,
    border: 0,
    background: "transparent",
    borderRadius: "inherit",
    font: "inherit",
    color: "inherit",
    textDecoration: "none",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-start",
    padding: 12,
    gap: 8,
    flex: 1,
    width: "100%",
    cursor: friend.link ? "pointer" : "default",
  };

  const hoverHandlers = {
    onMouseEnter: () => onHover(friend.id),
    onMouseLeave: () => onHover(null),
    onFocus: () => onHover(friend.id),
    onBlur: () => onHover(null),
  };

  const ariaLabel = `${friend.name}${friend.headline ? ` — ${friend.headline}` : ""}`;

  const innerChildren = (
    <>
      <Avatar
        name={friend.name}
        photo={friend.photo}
        size={52}
        accent={accent}
      />
      <div
        style={{
          fontFamily: "var(--font-display, var(--font-sans), ui-sans-serif)",
          fontSize: 15,
          fontWeight: 600,
          color: "var(--ink, #1a1a2e)",
          textAlign: "center",
          lineHeight: 1.25,
          width: "100%",
          wordBreak: "break-word",
        }}
      >
        {friend.name}
      </div>
      {friend.headline
        ? splitHeadline(friend.headline).map((segment, i) => (
            <div
              key={i}
              style={{
                fontFamily: "var(--font-mono, ui-monospace), monospace",
                fontSize: 12,
                letterSpacing: "0",
                color: "var(--ink-muted, rgba(26,26,46,0.88))",
                textAlign: "center",
                lineHeight: 1.3,
                width: "100%",
                wordBreak: "break-word",
              }}
            >
              {segment}
            </div>
          ))
        : null}
    </>
  );

  return (
    <foreignObject
      x={position.x}
      y={position.y}
      width={width}
      height={height + 8}
      style={{ overflow: "visible" }}
    >
      <div data-node-id={friend.id} style={outerTileStyle} {...hoverHandlers}>
        {friend.link ? (
          <a
            href={friend.link}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            onClick={(e) => {
              if (onSuppressClick(friend.id)) e.preventDefault();
            }}
            style={innerContentStyle}
          >
            {innerChildren}
          </a>
        ) : (
          <div role="group" aria-label={ariaLabel} style={innerContentStyle}>
            {innerChildren}
          </div>
        )}
        {!isNarrow ? (
          <GripHandle
            id={friend.id}
            name={friend.name}
            onNudge={onNudge}
            onNodePointerDown={onNodePointerDown}
          />
        ) : null}
      </div>
    </foreignObject>
  );
}

function RootTile<T extends string>({
  node,
  accent,
  engaged,
  isNarrow,
  onNodePointerDown,
  onNudge,
  onSuppressClick,
}: {
  node: RootGraphNode;
  accent: string;
  engaged: boolean;
  isNarrow: boolean;
  onNodePointerDown: (e: React.PointerEvent<HTMLElement>, id: string) => void;
  onNudge: (id: string, delta: Vec) => void;
  onSuppressClick: (id: string) => boolean;
  _t?: T;
}) {
  const { root, position, width, height, id } = node;

  const outerRootStyle: React.CSSProperties = {
    all: "unset",
    boxSizing: "border-box",
    width,
    minHeight: height,
    display: "flex",
    flexDirection: "column",
    // See FriendTile note on `position: relative` + foreignObject + iOS WebKit.
    ...(isNarrow ? null : { position: "relative" as const }),
    borderRadius: ROOT_RADIUS,
    touchAction: engaged ? "none" : "pan-y",
    ...glassStyle,
    boxShadow: `0 0 0 2px ${tint(accent, 33)}, 0 10px 32px ${tint(accent, 18)}, inset 0 1px 0 rgba(255,255,255,0.55)`,
    cursor: root.link ? "pointer" : undefined,
  };

  const innerContentStyle: React.CSSProperties = {
    margin: 0,
    border: 0,
    background: "transparent",
    borderRadius: "inherit",
    font: "inherit",
    color: "inherit",
    textDecoration: "none",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    gap: 10,
    flex: 1,
    width: "100%",
    cursor: root.link ? "pointer" : "default",
  };

  const innerChildren = (
    <>
      <Avatar name={root.name} photo={root.photo} size={72} accent={accent} />
      <div
        style={{
          fontFamily: "var(--font-display, var(--font-sans), ui-sans-serif)",
          fontSize: 17,
          fontWeight: 700,
          color: "var(--ink, #1a1a2e)",
          textAlign: "center",
          lineHeight: 1.25,
          wordBreak: "break-word",
        }}
      >
        {root.name}
      </div>
      {root.headline ? (
        <div
          style={{
            fontFamily: "var(--font-mono, ui-monospace), monospace",
            fontSize: 12,
            letterSpacing: "0.5px",
            color: accent,
            textTransform: "uppercase",
            textAlign: "center",
            wordBreak: "break-word",
          }}
        >
          {root.headline}
        </div>
      ) : null}
    </>
  );

  return (
    <foreignObject
      x={position.x}
      y={position.y}
      width={width}
      height={height + 8}
      style={{ overflow: "visible" }}
    >
      <div data-node-id={id} style={outerRootStyle}>
        {root.link ? (
          <a
            href={root.link}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            onClick={(e) => {
              if (onSuppressClick(id)) e.preventDefault();
            }}
            style={innerContentStyle}
          >
            {innerChildren}
          </a>
        ) : (
          <div aria-label={root.name} style={innerContentStyle}>
            {innerChildren}
          </div>
        )}
        {!isNarrow ? (
          <GripHandle
            id={id}
            name={root.name}
            onNudge={onNudge}
            onNodePointerDown={onNodePointerDown}
          />
        ) : null}
      </div>
    </foreignObject>
  );
}

function ZoomButton({
  label,
  glyph,
  onClick,
}: {
  label: string;
  glyph: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--paper-edge,rgba(26,26,46,0.1))] bg-[var(--paper,rgba(251,250,247,0.95))] text-lg text-[var(--ink,#1a1a2e)] hover:text-[var(--brand-ink,#0b5a6e)]"
    >
      <span aria-hidden>{glyph}</span>
    </button>
  );
}

type ViewState = { tx: number; ty: number; scale: number };
type DragState =
  | {
      kind: "node";
      id: string;
      pointerId: number;
      startClientX: number;
      startClientY: number;
      nodeStartX: number;
      nodeStartY: number;
      moved: boolean;
    }
  | {
      kind: "pan";
      pointerId: number;
      lastClientX: number;
      lastClientY: number;
      moved: boolean;
    };

export function FriendGraph<T extends string = string>({
  root,
  friends,
  tags,
  height = 640,
  className,
}: FriendGraphProps<T>) {
  const reduceMotion = useReducedMotion() ?? false;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>({ tx: 0, ty: 0, scale: 1 });
  const [panning, setPanning] = useState(false);
  const [positions, setPositions] = useState<Record<string, Vec>>({});
  // Engagement gates wheel-zoom + touch capture so the graph doesn't steal
  // page scroll. User clicks/taps the canvas to engage; clicking outside or
  // pressing Escape disengages.
  const [engaged, setEngaged] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef<Set<string>>(new Set());
  // Flips true once the user manually zooms, so container resize doesn't
  // snap them back to the auto-fit scale.
  const userZoomedRef = useRef(false);
  // Live map of active touch pointers, used to detect two-finger pinch.
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  // While set, two fingers are down and we're zooming/panning around their
  // midpoint instead of running a node/pan drag.
  const pinchRef = useRef<{
    startDist: number;
    startScale: number;
    contentMid: { x: number; y: number };
  } | null>(null);
  // Narrow viewport flag — used to disable expensive continuous animations
  // (water ripples) on mobile where compositing is already strained by the
  // foreignObject tiles + tag-blob blur filter.
  const [isNarrow, setIsNarrow] = useState(false);
  // Visibility flag — pauses the infinite ripple + dashed-edge animations
  // when the graph scrolls offscreen. Without this, framer-motion keeps the
  // SVG layer hot even when the user has scrolled past the section.
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(
      "(max-width: 768px), (hover: none) and (pointer: coarse)",
    );
    const update = () => setIsNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const baseLayout = useMemo(
    () => computeGraph<T>(root, friends as FriendNode<T>[], tags),
    [root, friends, tags],
  );

  // Apply user-dragged position overrides.
  const nodes = useMemo<GraphNode<T>[]>(() => {
    return baseLayout.nodes.map((n) => {
      const override = positions[n.id];
      return override ? { ...n, position: override } : n;
    });
  }, [baseLayout.nodes, positions]);

  const nodesById = useMemo(() => {
    const m = new Map<string, GraphNode<T>>();
    for (const n of nodes) m.set(n.id, n);
    return m;
  }, [nodes]);

  const rootAccent = "var(--brand-ink, #0b5a6e)";

  // Wheel zoom centered on cursor. Only active when the graph is engaged —
  // otherwise wheel events pass through to the page so the user can scroll
  // past the section without getting stuck in the graph. React's onWheel is
  // passive, so attach manually with passive:false to cancel page scroll
  // once engagement is confirmed.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheel = (e: WheelEvent) => {
      if (!engaged) return;
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const aspectScale = Math.min(
        rect.width / baseLayout.viewBox.width,
        rect.height / baseLayout.viewBox.height,
      );
      const offsetX = (rect.width - baseLayout.viewBox.width * aspectScale) / 2;
      const offsetY =
        (rect.height - baseLayout.viewBox.height * aspectScale) / 2;
      const cursorX =
        (e.clientX - rect.left - offsetX) / aspectScale + baseLayout.viewBox.x;
      const cursorY =
        (e.clientY - rect.top - offsetY) / aspectScale + baseLayout.viewBox.y;

      userZoomedRef.current = true;
      setView((v) => {
        const factor = Math.exp(-e.deltaY * 0.0015);
        const newScale = Math.max(MIN_SCALE, v.scale * factor);
        const k = newScale / v.scale;
        return {
          tx: cursorX - (cursorX - v.tx) * k,
          ty: cursorY - (cursorY - v.ty) * k,
          scale: newScale,
        };
      });
    };

    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [
    engaged,
    baseLayout.viewBox.x,
    baseLayout.viewBox.y,
    baseLayout.viewBox.width,
    baseLayout.viewBox.height,
  ]);

  // Disengage when user clicks outside the graph or presses Escape, so the
  // page can scroll freely again.
  useEffect(() => {
    if (!engaged) return;
    const onPointerDown = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) setEngaged(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEngaged(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [engaged]);

  // Reset to the natural viewBox fit whenever the graph/viewport changes and
  // the user hasn't manually zoomed. Any zoom factor > 1 on a narrow screen
  // pushes edge friends outside the viewBox (graph bbox ≈ viewBox by
  // construction), so we render at scale 1 and let users pinch in to inspect
  // individual tiles — that keeps every friend on screen at first glance,
  // and the pinch gesture we added below fills the "I want to read a name"
  // need without clipping anything.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const fit = () => {
      if (userZoomedRef.current) return;
      setView((v) =>
        v.scale === 1 && v.tx === 0 && v.ty === 0
          ? v
          : { tx: 0, ty: 0, scale: 1 },
      );
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [
    baseLayout.viewBox.x,
    baseLayout.viewBox.y,
    baseLayout.viewBox.width,
    baseLayout.viewBox.height,
  ]);

  const screenDeltaToViewBox = (dxScreen: number, dyScreen: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const aspectScale = Math.min(
      rect.width / baseLayout.viewBox.width,
      rect.height / baseLayout.viewBox.height,
    );
    return {
      x: dxScreen / aspectScale / view.scale,
      y: dyScreen / aspectScale / view.scale,
    };
  };

  // Convert a screen (client) point to viewBox coords, accounting for the
  // xMidYMid meet centering applied by preserveAspectRatio.
  const clientToViewBox = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const aspectScale = Math.min(
      rect.width / baseLayout.viewBox.width,
      rect.height / baseLayout.viewBox.height,
    );
    const offsetX = (rect.width - baseLayout.viewBox.width * aspectScale) / 2;
    const offsetY = (rect.height - baseLayout.viewBox.height * aspectScale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / aspectScale + baseLayout.viewBox.x,
      y: (clientY - rect.top - offsetY) / aspectScale + baseLayout.viewBox.y,
    };
  };

  // Register a touch pointer. Returns true if this pointer triggers pinch
  // mode (caller should skip starting a single-finger drag/pan).
  const trackTouchPointer = (
    pointerId: number,
    clientX: number,
    clientY: number,
  ): boolean => {
    pointersRef.current.set(pointerId, { x: clientX, y: clientY });
    if (pointersRef.current.size < 2) return false;
    // Entering pinch mode — cancel any in-progress single-finger drag.
    if (dragRef.current) {
      dragRef.current = null;
      setPanning(false);
    }
    const pts = [...pointersRef.current.values()].slice(0, 2);
    const [p1, p2] = pts;
    const startDist = Math.max(1, Math.hypot(p1.x - p2.x, p1.y - p2.y));
    const midVB = clientToViewBox((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
    // Content-space point anchored under the midpoint. We keep this point
    // glued to the current midpoint throughout the gesture.
    const contentMid = {
      x: (midVB.x - view.tx) / view.scale,
      y: (midVB.y - view.ty) / view.scale,
    };
    pinchRef.current = {
      startDist,
      startScale: view.scale,
      contentMid,
    };
    userZoomedRef.current = true;
    // Pinch is a clear "interact with graph" intent — auto-engage so the
    // user doesn't need a prior tap, and so touch-action: none claims
    // subsequent gestures.
    if (!engaged) setEngaged(true);
    return true;
  };

  const updatePinch = () => {
    const pinch = pinchRef.current;
    if (!pinch) return;
    const pts = [...pointersRef.current.values()].slice(0, 2);
    if (pts.length < 2) return;
    const [p1, p2] = pts;
    const dist = Math.max(1, Math.hypot(p1.x - p2.x, p1.y - p2.y));
    const midVB = clientToViewBox((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
    const newScale = Math.max(
      MIN_SCALE,
      pinch.startScale * (dist / pinch.startDist),
    );
    // Keep contentMid glued to midVB: midVB = contentMid * newScale + t.
    setView({
      tx: midVB.x - pinch.contentMid.x * newScale,
      ty: midVB.y - pinch.contentMid.y * newScale,
      scale: newScale,
    });
  };

  const releaseTouchPointer = (pointerId: number) => {
    pointersRef.current.delete(pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
  };

  const onNodePointerDown = (
    e: React.PointerEvent<HTMLElement>,
    id: string,
  ) => {
    const node = nodesById.get(id);
    if (!node) return;
    // Stop bubbling so the SVG's pointerdown doesn't start a pan at the
    // same time the user starts dragging a node.
    e.stopPropagation();
    // Track touch pointers so a second finger anywhere triggers pinch.
    if (e.pointerType === "touch") {
      const enteredPinch = trackTouchPointer(e.pointerId, e.clientX, e.clientY);
      if (enteredPinch) {
        svgRef.current?.setPointerCapture(e.pointerId);
        return;
      }
    }
    // Pre-engagement on touch: let the browser handle the gesture natively
    // (touch-action: pan-y → vertical scroll, tap → click → link nav).
    if (!engaged && e.pointerType === "touch") return;
    dragRef.current = {
      kind: "node",
      id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      nodeStartX: node.position.x,
      nodeStartY: node.position.y,
      moved: false,
    };
    // Capture is deferred to onPointerMove (once movement exceeds the drag
    // threshold). Capturing on pointerdown causes the synthesized `click`
    // to be retargeted to the SVG in some browsers, which breaks link
    // navigation when the user clicks a name without dragging.
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    // Track pointers before any early-return so pinch detection works even
    // when the first finger landed on a node (node handler called stop-
    // Propagation, so only the second finger's event reaches us here).
    if (e.pointerType === "touch") {
      const enteredPinch = trackTouchPointer(e.pointerId, e.clientX, e.clientY);
      if (enteredPinch) {
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }
    const target = e.target as Element;
    if (target.closest("[data-node-id]")) return; // handled by node handler
    if (target.closest("a, button, input")) return;
    // Touch users can still use a vertical-swipe gesture to scroll past the
    // section because touch-action: pan-y is on the SVG when not engaged;
    // we only start panning for mouse or once engaged.
    if (!engaged && e.pointerType === "touch") return;
    dragRef.current = {
      kind: "pan",
      pointerId: e.pointerId,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      moved: false,
    };
    setPanning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    // Keep the tracked pointer position current for pinch math.
    if (e.pointerType === "touch" && pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pinchRef.current) {
      updatePinch();
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const threshold =
      e.pointerType === "touch" ? TOUCH_DRAG_THRESHOLD : DRAG_THRESHOLD;
    if (drag.kind === "node") {
      const dxScreen = e.clientX - drag.startClientX;
      const dyScreen = e.clientY - drag.startClientY;
      if (!drag.moved && Math.hypot(dxScreen, dyScreen) > threshold) {
        drag.moved = true;
        // Now that we've decided this is a drag, lock the pointer to the
        // SVG so subsequent moves stay glued even if the cursor exits the
        // tile bounds.
        svgRef.current?.setPointerCapture(e.pointerId);
      }
      if (!drag.moved) return;
      const { x: dx, y: dy } = screenDeltaToViewBox(dxScreen, dyScreen);
      setPositions((prev) => ({
        ...prev,
        [drag.id]: {
          x: drag.nodeStartX + dx,
          y: drag.nodeStartY + dy,
        },
      }));
    } else {
      const dxScreen = e.clientX - drag.lastClientX;
      const dyScreen = e.clientY - drag.lastClientY;
      drag.lastClientX = e.clientX;
      drag.lastClientY = e.clientY;
      if (
        !drag.moved &&
        Math.abs(dxScreen) + Math.abs(dyScreen) > threshold
      ) {
        drag.moved = true;
      }
      const { x: dx, y: dy } = screenDeltaToViewBox(dxScreen, dyScreen);
      setView((v) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
    }
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "touch") {
      releaseTouchPointer(e.pointerId);
    }
    const drag = dragRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      if (drag.kind === "node" && drag.moved) {
        suppressClickRef.current.add(drag.id);
      }
      dragRef.current = null;
      setPanning(false);
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const nudgeNode = (id: string, delta: Vec) => {
    const node = nodesById.get(id);
    if (!node) return;
    setPositions((prev) => {
      const from = prev[id] ?? node.position;
      return { ...prev, [id]: { x: from.x + delta.x, y: from.y + delta.y } };
    });
  };

  // Zoom around the middle of the canvas, for people without a wheel or a
  // pinch gesture.
  const zoomBy = (factor: number) => {
    const { x, y, width, height: h } = baseLayout.viewBox;
    const cx = x + width / 2;
    const cy = y + h / 2;
    userZoomedRef.current = true;
    setView((v) => {
      const scale = Math.max(MIN_SCALE, v.scale * factor);
      const k = scale / v.scale;
      return { tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k, scale };
    });
  };
  const resetView = () => {
    userZoomedRef.current = false;
    setView({ tx: 0, ty: 0, scale: 1 });
  };

  const consumeClickSuppression = (id: string): boolean => {
    if (suppressClickRef.current.has(id)) {
      suppressClickRef.current.delete(id);
      return true;
    }
    return false;
  };

  // Tag blobs — for each tag shared by 2+ friends, compute the convex hull
  // of their live positions and render a soft colored region behind the
  // graph. Multi-tag friends sit in overlapping blobs by construction.
  const BLOB_OPACITY = 0.16;
  const tagBlobs = useMemo(() => {
    const byTag = new Map<
      string,
      { centers: { x: number; y: number }[]; tileTopY: number }
    >();
    for (const n of nodes) {
      if (n.kind !== "friend") continue;
      const c = nodeCenter(n);
      const top = n.position.y;
      for (const t of n.friend.tags as string[]) {
        const bucket = byTag.get(t);
        if (bucket) {
          bucket.centers.push(c);
          bucket.tileTopY = Math.min(bucket.tileTopY, top);
        } else {
          byTag.set(t, { centers: [c], tileTopY: top });
        }
      }
    }
    return [...byTag.entries()]
      .filter(([, b]) => b.centers.length >= 2)
      .map(([tag, b]) => {
        const raw =
          (tags?.[tag as T]?.color as string | undefined) ?? "#8b94a5";
        const color = /^#[0-9a-f]{8}$/i.test(raw) ? raw.slice(0, 7) : raw;
        return { tag, color, points: b.centers, tileTopY: b.tileTopY };
      });
  }, [nodes, tags]);

  // Compute live edge endpoints from the current node positions.
  const renderedEdges = useMemo(
    () =>
      baseLayout.edges.map((edge, i) => {
        const a = nodesById.get(edge.a);
        const b = nodesById.get(edge.b);
        if (!a || !b) return null;
        const aCenter = nodeCenter(a);
        const bCenter = nodeCenter(b);
        const from = nodeEdgeTowards(a, bCenter);
        const to = nodeEdgeTowards(b, aCenter);
        const involvesRoot = a.kind === "root" || b.kind === "root";
        return {
          key: i,
          from,
          to,
          involvesRoot,
          color: edge.color,
          sharedTags: edge.sharedTags,
        };
      }),
    [baseLayout.edges, nodesById],
  );

  const viewBoxAttr = `${baseLayout.viewBox.x} ${baseLayout.viewBox.y} ${baseLayout.viewBox.width} ${baseLayout.viewBox.height}`;
  const viewTransform = `translate(${view.tx} ${view.ty}) scale(${view.scale})`;

  return (
    <div
      ref={containerRef}
      className={className}
      onClick={() => {
        if (!engaged) setEngaged(true);
      }}
      style={{
        width: "100%",
        position: "relative",
        // When not engaged, allow vertical page scroll to pass through touch
        // gestures on the graph. Once engaged, the graph claims the gesture.
        touchAction: engaged ? "none" : "pan-y",
      }}
    >
      <style>{FRIEND_GRAPH_CSS}</style>
      {/* Three stacked SVGs sharing one viewBox + pan/zoom transform. Each is
          its own compositor layer, so the looping ripples and dashed edges
          repaint only the middle layer — not the blurred tag blobs underneath
          or the HTML tiles on top. */}
      <svg
        aria-hidden
        viewBox={viewBoxAttr}
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none absolute inset-0"
        style={{ width: "100%", height, overflow: "hidden", willChange: "transform" }}
      >
        <defs>
          {/* Gaussian blur used for the tag blobs — gives the hull edges
              a soft watercolor bleed instead of a sharp polygon outline,
              matching the guóhuà ink-wash aesthetic used site-wide. */}
          <filter
            id="ink-wash-blob"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        <g transform={viewTransform}>
          {/* Tag blob shapes — rendered inside a blur filter so the hull
              edges bleed like ink on rice paper. Skip filter on mobile:
              SVG feGaussianBlur with stdDeviation=14 is a massive per-frame
              cost on phone GPUs. */}
          <g filter={isNarrow ? undefined : "url(#ink-wash-blob)"}>
            {tagBlobs.map((blob) => {
              if (blob.points.length === 2) {
                const [p1, p2] = blob.points;
                return (
                  <path
                    key={`blob-shape-${blob.tag}`}
                    d={`M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke={blob.color}
                    strokeOpacity={BLOB_OPACITY}
                    strokeLinecap="round"
                  />
                );
              }
              const hull = convexHull(blob.points);
              if (hull.length < 3) return null;
              const d =
                hull
                  .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
                  .join(" ") + " Z";
              return (
                <path
                  key={`blob-shape-${blob.tag}`}
                  d={d}
                  fill={blob.color}
                  fillOpacity={BLOB_OPACITY}
                  stroke={blob.color}
                  strokeOpacity={BLOB_OPACITY}
                  strokeLinejoin="round"
                />
              );
            })}
          </g>
          {/* Tag labels — rendered outside the blur filter so they stay
              crisp against the softened hull. */}
          {tagBlobs.map((blob) => {
            const label =
              (tags?.[blob.tag as T]?.label as string | undefined) ?? blob.tag;
            const xs = blob.points.map((p) => p.x);
            const labelX = xs.reduce((s, v) => s + v, 0) / xs.length;
            const labelY = blob.tileTopY - 12;
            return (
              <text
                key={`blob-label-${blob.tag}`}
                x={labelX}
                y={labelY}
                fontSize={16}
                fontFamily="var(--font-mono, ui-monospace), monospace"
                fill={blob.color}
                                textAnchor="middle"
                style={{
                  letterSpacing: "1.5px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  pointerEvents: "none",
                  userSelect: "none",
                }}
              >
                {label}
              </text>
            );
          })}
        </g>
      </svg>
      <svg
        aria-hidden
        viewBox={viewBoxAttr}
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none absolute inset-0"
        style={{ width: "100%", height, overflow: "hidden", willChange: "transform" }}
      >
        <g transform={viewTransform}>
          {/* Water ripples pulsing outward from the root — three concentric
              rings on staggered loops evoke a dropped stone on still water.
              Animated with a CSS transform (no JS per frame). Skipped on
              narrow viewports to save battery. */}
          {!reduceMotion &&
            !isNarrow &&
            isVisible &&
            (() => {
              const rootN = nodes.find(
                (n): n is RootGraphNode => n.kind === "root",
              );
              if (!rootN) return null;
              const cx = rootN.position.x + rootN.width / 2;
              const cy = rootN.position.y + rootN.height / 2;
              const baseR = Math.max(rootN.width, rootN.height) / 2 + 14;
              return (
                <g style={{ pointerEvents: "none" }}>
                  {[0, 1.3, 2.6].map((delay) => (
                    <circle
                      key={`ripple-${delay}`}
                      className="fg-ripple"
                      cx={cx}
                      cy={cy}
                      r={baseR}
                      fill="none"
                      stroke={rootAccent}
                      strokeWidth={1.5}
                      vectorEffect="non-scaling-stroke"
                      style={
                        {
                          "--fg-ripple-scale": (baseR + 140) / baseR,
                          animationDelay: `${delay}s`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </g>
              );
            })()}
          {/* MST edges — drawn first so tiles sit above them. Root edges
              render as a dotted line whose dots flow toward the root, so
              the hub connection reads as "active"; friend↔friend edges
              are solid in their shared-tag color. */}
          {renderedEdges.map((e) => {
            if (!e) return null;
            if (e.involvesRoot) {
              // Dash cycle (2 + 10) must match the fg-dash-flow keyframe offset.
              const pattern = "2 10";
              return (
                <line
                  key={`edge-${e.key}`}
                  className={
                    reduceMotion || isNarrow || !isVisible
                      ? undefined
                      : "fg-dash-flow"
                  }
                  x1={e.from.x}
                  y1={e.from.y}
                  x2={e.to.x}
                  y2={e.to.y}
                  stroke={rootAccent}
                  strokeOpacity={0.85}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={pattern}
                />
              );
            }
            return (
              <line
                key={`edge-${e.key}`}
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke={e.color ?? rootAccent}
                strokeOpacity={0.8}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            );
          })}

        </g>
      </svg>
      <svg
        ref={svgRef}
        viewBox={viewBoxAttr}
        preserveAspectRatio="xMidYMid meet"
        // A group, not an image: role="img" would hide every friend link
        // inside from screen readers.
        role="group"
        aria-label={`Friend network graph with ${friends.length} connections.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          width: "100%",
          height,
          display: "block",
          overflow: "hidden",
          position: "relative",
          willChange: "transform",
          cursor: panning ? "grabbing" : engaged ? "grab" : "pointer",
          userSelect: "none",
          touchAction: engaged ? "none" : "pan-y",
        }}
      >
        <rect
          x={baseLayout.viewBox.x}
          y={baseLayout.viewBox.y}
          width={baseLayout.viewBox.width}
          height={baseLayout.viewBox.height}
          fill="transparent"
        />


        <g transform={viewTransform}>



          {/* Nodes. Reveal animation is one-shot on first mount; it does
              not replay when the user drags a node afterward. */}
          <motion.g
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }
            }
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            transition={{
              duration: reduceMotion ? 0.3 : 0.6,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {nodes.map((n) =>
              n.kind === "root" ? (
                <RootTile
                  key={n.id}
                  node={n}
                  accent={rootAccent}
                  engaged={engaged}
                  isNarrow={isNarrow}
                  onNodePointerDown={onNodePointerDown}
                  onNudge={nudgeNode}
                  onSuppressClick={consumeClickSuppression}
                />
              ) : (
                <FriendTile
                  key={n.id}
                  node={n}
                  hovered={hoveredId === n.friend.id}
                  engaged={engaged}
                  isNarrow={isNarrow}
                  onHover={setHoveredId}
                  onNodePointerDown={onNodePointerDown}
                  onNudge={nudgeNode}
                  onSuppressClick={consumeClickSuppression}
                />
              ),
            )}
          </motion.g>
        </g>
      </svg>
      <div
        role="group"
        aria-label="Graph zoom"
        className="absolute bottom-3 left-3 flex gap-1.5"
      >
        <ZoomButton label="Zoom out" glyph="−" onClick={() => zoomBy(1 / 1.4)} />
        <ZoomButton label="Zoom in" glyph="+" onClick={() => zoomBy(1.4)} />
        <ZoomButton label="Reset zoom" glyph="⟲" onClick={resetView} />
      </div>
      {!engaged ? (
        <div
          aria-hidden
          className="pointer-events-none absolute right-3 bottom-3 rounded-full border border-[var(--glass-border,rgba(255,255,255,0.55))] bg-[var(--glass-bg,rgba(248,247,244,0.72))] px-3 py-1.5 font-mono text-xs tracking-[1.5px] text-[var(--ink-muted,rgba(26,26,46,0.64))] uppercase backdrop-blur-md"
        >
          Click to interact
        </div>
      ) : null}
    </div>
  );
}
