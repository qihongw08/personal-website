"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "@/content/profile";
import { DashedLink } from "@/components/shared/DashedLink";
import { Pause, Play } from "lucide-react";
import { setMotionPaused, useMotionPaused } from "@/lib/motion-pause";
import { HanziChar } from "./HanziChar";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/use-media-query";

// The name loop alternates two lines. The Chinese one types its greeting,
// then writes the name itself stroke by stroke.
const LINES = [
  { typed: `Hello, I'm ${profile.name.en}`, written: [] as string[] },
  { typed: "你好，我是", written: Array.from(profile.name.cn) },
];

const INFO_LINES = [
  ...profile.education.map((e) =>
    e.degree
      ? `${e.degree} @ ${e.school}, ${e.year}`
      : `${e.school}, ${e.year}`,
  ),
];

const CMDS = {
  name: "echo $NAME",
  about: "cat education.txt",
  links: "ls ~/connections",
} as const;

const CMD_MS = 45;
const INFO_TYPE_MS = 28;
const LINE_PAUSE = 220;

const NAME_TYPE_MS = 70;
const NAME_ERASE_MS = 35;
const NAME_HOLD_MS = 1600;

const TERM_FONT =
  "var(--font-mono), 'SF Mono', 'Fira Code', 'Cascadia Code', ui-monospace, monospace";

type Stage = "cmd1" | "name-first" | "cmd2" | "info" | "cmd3" | "done";

const NAME_STYLE = {
  fontSize: "clamp(24px, 4vw, 36px)",
  lineHeight: 1.15,
  minHeight: "1.15em",
} as const;

function BlinkCursor({
  color = "var(--brand)",
  height = "0.9em",
}: {
  color?: string;
  height?: string;
}) {
  return (
    <span
      aria-hidden
      className="ambient-motion ml-1 inline-block"
      style={{
        width: "2px",
        height,
        verticalAlign: "-0.12em",
        background: color,
        animation: "blink 1s step-end infinite",
      }}
    />
  );
}

// The EN ↔ CN name loop runs for as long as the page is open, so it lives in
// its own component: each keystroke re-renders this one line, not the whole
// terminal. It holds still while `paused` (terminal off-screen or tab
// hidden) and picks up where it left off; a character interrupted mid-stroke
// is rewritten from its first stroke.
type NamePhase = "typing" | "writing" | "holding" | "erasing";

function TypedName({
  paused,
  onFirstComplete,
}: {
  paused: boolean;
  onFirstComplete: () => void;
}) {
  const [lineIdx, setLineIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [written, setWritten] = useState(0);
  const [phase, setPhase] = useState<NamePhase>("typing");
  // Set when the callback actually fires, so a pause that cancels the timer
  // can't swallow it and stall the boot sequence.
  const firstReported = useRef(false);
  const line = LINES[lineIdx];

  useEffect(() => {
    if (paused) return;
    if (phase === "typing") {
      if (typed.length < line.typed.length) {
        const t = setTimeout(
          () => setTyped(line.typed.slice(0, typed.length + 1)),
          NAME_TYPE_MS,
        );
        return () => clearTimeout(t);
      }
      const t = setTimeout(
        () => setPhase(line.written.length > 0 ? "writing" : "holding"),
        0,
      );
      return () => clearTimeout(t);
    }
    if (phase === "writing") {
      // HanziChar reports each finished character; move on after the last.
      if (written < line.written.length) return;
      const t = setTimeout(() => setPhase("holding"), 0);
      return () => clearTimeout(t);
    }
    if (phase === "holding") {
      const timers = [setTimeout(() => setPhase("erasing"), NAME_HOLD_MS)];
      if (!firstReported.current) {
        timers.push(
          setTimeout(() => {
            firstReported.current = true;
            onFirstComplete();
          }, LINE_PAUSE),
        );
      }
      return () => timers.forEach(clearTimeout);
    }
    if (written > 0) {
      const t = setTimeout(() => setWritten((w) => w - 1), NAME_ERASE_MS * 2);
      return () => clearTimeout(t);
    }
    if (typed.length > 0) {
      const t = setTimeout(() => setTyped(typed.slice(0, -1)), NAME_ERASE_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setLineIdx((i) => (i + 1) % LINES.length);
      setPhase("typing");
    }, 0);
    return () => clearTimeout(t);
  }, [paused, phase, typed, written, line, onFirstComplete]);

  const onCharWritten = useCallback(() => setWritten((w) => w + 1), []);
  const writing = phase === "writing" && !paused && written < line.written.length;
  const chars = line.written.slice(0, written + (writing ? 1 : 0));

  return (
    <div
      aria-hidden
      className="mt-3 font-display font-bold text-[var(--ink)]"
      style={NAME_STYLE}
    >
      {line.written.length > 0
        ? Array.from(typed).map((char, i) =>
            HAN.test(char) ? (
              <HanziChar key={`${lineIdx}-t${i}`} char={char} animate={false} />
            ) : (
              // Regular weight, so punctuation doesn't outweigh the brush
              // strokes around it.
              <span key={`${lineIdx}-t${i}`} className="font-normal">
                {char}
              </span>
            ),
          )
        : typed}
      {chars.map((char, i) => (
        <HanziChar
          key={`${lineIdx}-${i}`}
          char={char}
          onDone={i === written ? onCharWritten : noop}
        />
      ))}
      <BlinkCursor color="var(--brand)" height="0.8em" />
    </div>
  );
}

const noop = () => {};
const HAN = /\p{Script=Han}/u;

export function Terminal() {
  // Reduced motion skips the boot sequence and the name loop: everything
  // renders in its final state, derived below instead of typed.
  // Pausing from the title bar does the same until it is played again.
  const reduceMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const motionPaused = useMotionPaused();
  const instant = reduceMotion || motionPaused;

  // Sequenced boot
  const [stage, setStage] = useState<Stage>("cmd1");
  const [cmd1, setCmd1] = useState("");
  const [cmd2, setCmd2] = useState("");
  const [cmd3, setCmd3] = useState("");
  const [infoIdx, setInfoIdx] = useState(0);
  const [typedInfo, setTypedInfo] = useState<string[]>([""]);

  // The name loop only runs while someone can see it.
  const rootRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      setOnScreen(entry.isIntersecting),
    );
    io.observe(el);
    const onVisibility = () =>
      setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const onNameTyped = useCallback(
    () => setStage((s) => (s === "name-first" ? "cmd2" : s)),
    [],
  );

  // Type cmd1
  useEffect(() => {
    if (instant || stage !== "cmd1") return;
    if (cmd1.length < CMDS.name.length) {
      const t = setTimeout(
        () => setCmd1(CMDS.name.slice(0, cmd1.length + 1)),
        CMD_MS,
      );
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStage("name-first"), LINE_PAUSE);
    return () => clearTimeout(t);
  }, [instant, stage, cmd1]);

  // Type cmd2
  useEffect(() => {
    if (instant || stage !== "cmd2") return;
    if (cmd2.length < CMDS.about.length) {
      const t = setTimeout(
        () => setCmd2(CMDS.about.slice(0, cmd2.length + 1)),
        CMD_MS,
      );
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStage("info"), LINE_PAUSE);
    return () => clearTimeout(t);
  }, [instant, stage, cmd2]);

  // Type info lines
  useEffect(() => {
    if (instant || stage !== "info") return;
    if (infoIdx >= INFO_LINES.length) {
      const t = setTimeout(() => setStage("cmd3"), LINE_PAUSE);
      return () => clearTimeout(t);
    }
    const target = INFO_LINES[infoIdx];
    const current = typedInfo[infoIdx] ?? "";
    if (current.length < target.length) {
      const t = setTimeout(() => {
        setTypedInfo((prev) => {
          const next = [...prev];
          next[infoIdx] = target.slice(0, current.length + 1);
          return next;
        });
      }, INFO_TYPE_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setInfoIdx((i) => i + 1);
      setTypedInfo((prev) => [...prev, ""]);
    }, LINE_PAUSE);
    return () => clearTimeout(t);
  }, [instant, stage, infoIdx, typedInfo]);

  // Type cmd3
  useEffect(() => {
    if (instant || stage !== "cmd3") return;
    if (cmd3.length < CMDS.links.length) {
      const t = setTimeout(
        () => setCmd3(CMDS.links.slice(0, cmd3.length + 1)),
        CMD_MS,
      );
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStage("done"), LINE_PAUSE);
    return () => clearTimeout(t);
  }, [instant, stage, cmd3]);

  const view = instant
    ? {
        stage: "done" as Stage,
        cmd1: CMDS.name,
        cmd2: CMDS.about,
        cmd3: CMDS.links,
        info: INFO_LINES,
      }
    : { stage, cmd1, cmd2, cmd3, info: typedInfo };
  const done = view.stage === "done";
  const nameStarted = view.stage !== "cmd1";

  const cmdLine = (text: string, full: string, active: boolean) => (
    <div
      aria-hidden
      style={{
        color: "var(--ink-faint)",
        fontSize: 14,
        minHeight: "1.5em",
      }}
    >
      <span className="font-semibold text-[var(--brand-ink)]">❯ </span>
      {text}
      {active && text.length < full.length && (
        <BlinkCursor color="var(--ink-faint)" height="0.85em" />
      )}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="glass-card mx-auto w-full max-w-[720px] overflow-hidden rounded-xl"
    >
      <div
        className="flex items-center gap-2 px-4 py-2.5"
        style={{ background: "rgba(0,0,0,0.02)" }}
      >
        <div aria-hidden className="flex gap-1.5">
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: "#ff5f57" }}
          />
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: "#febc2e" }}
          />
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: "#28c840" }}
          />
        </div>
        <div
          aria-hidden
          className="flex-1 text-center text-[13px] text-[var(--ink-faint)]"
          style={{ fontFamily: TERM_FONT }}
        >
          qihong@portfolio ~ %
        </div>
        {/* The slot balances the traffic lights so the title stays centered.
            Nothing loops under reduced motion, so there's nothing to pause. */}
        <div className="flex w-[42px] justify-end">
          {!reduceMotion && (
            <button
              type="button"
              onClick={() => setMotionPaused(!motionPaused)}
              aria-label={motionPaused ? "Play animations" : "Pause animations"}
              title={motionPaused ? "Play animations" : "Pause animations"}
              className="relative flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors duration-200 after:absolute after:-inset-2 after:content-[''] hover:text-[var(--brand-ink)]"
            >
              {motionPaused ? (
                <Play size={14} aria-hidden />
              ) : (
                <Pause size={14} aria-hidden />
              )}
            </button>
          )}
        </div>
      </div>

      <div
        className="px-6 py-6"
        style={{ fontFamily: TERM_FONT, minHeight: 360 }}
      >
        {/* Screen readers get the finished text once, not every keystroke. */}
        <h1 className="sr-only">
          {profile.name.en} ({profile.name.cn})
        </h1>
        <ul className="sr-only">
          {INFO_LINES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        {/* cmd1 + name result */}
        {cmdLine(view.cmd1, CMDS.name, view.stage === "cmd1")}
        {nameStarted &&
          (instant ? (
            <div
              aria-hidden
              className="mt-3 font-display font-bold text-[var(--ink)]"
              style={NAME_STYLE}
            >
              {LINES[0].typed}
            </div>
          ) : (
            <TypedName
              paused={!onScreen || !pageVisible}
              onFirstComplete={onNameTyped}
            />
          ))}

        {/* cmd2 + info result */}
        {(view.stage === "cmd2" ||
          view.stage === "info" ||
          view.stage === "cmd3" ||
          done) && (
          <div style={{ marginTop: 24 }}>
            {cmdLine(view.cmd2, CMDS.about, view.stage === "cmd2")}
            <div
              aria-hidden
              className="mt-2 flex flex-col gap-1 text-[15px] text-[var(--ink-muted)]"
              style={{ minHeight: INFO_LINES.length * 24 }}
            >
              {INFO_LINES.map((_, i) => {
                const shown = view.info[i] ?? "";
                const isActive =
                  view.stage === "info" &&
                  i === infoIdx &&
                  infoIdx < INFO_LINES.length;
                if (shown === "" && !isActive) return <div key={i}>&nbsp;</div>;
                return (
                  <div key={i}>
                    {shown}
                    {isActive && (
                      <BlinkCursor color="var(--ink-muted)" height="0.9em" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* cmd3 + links result */}
        {(view.stage === "cmd3" || done) && (
          <div style={{ marginTop: 24 }}>
            {cmdLine(view.cmd3, CMDS.links, view.stage === "cmd3")}
            <ul
              aria-label="Connections"
              aria-hidden={!done}
              className="mt-2 flex flex-wrap gap-5 transition-opacity duration-500"
              style={{ opacity: done ? 1 : 0 }}
            >
              {Object.entries(profile.socials).map(([label, social]) => (
                <li key={label}>
                  <DashedLink
                    href={social.url}
                    tabIndex={done ? undefined : -1}
                    className="text-[15px]"
                  >
                    {label}/
                  </DashedLink>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Idle prompt: the session is ready for the next command. */}
        {done && (
          <div
            aria-hidden
            className="mt-6"
            style={{
              color: "var(--ink-faint)",
              fontSize: 14,
              minHeight: "1.5em",
              animation: "fadeIn 0.4s ease both",
            }}
          >
            <span className="font-semibold text-[var(--brand-ink)]">❯</span>
            <BlinkCursor color="var(--ink-faint)" height="0.85em" />
          </div>
        )}
      </div>
    </div>
  );
}
