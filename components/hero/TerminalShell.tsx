"use client";

import { useEffect, useRef, useState } from "react";
import { profile } from "@/content/profile";
import { terminal as copy } from "@/content/terminal";
import { setDaypartMode } from "@/lib/daypart";
import { completeCommand, runCommand, type Effect, type Line } from "@/lib/terminal";

type Entry = { id: number; input: string; lines: Line[] };

const MAX_ENTRIES = 40;
const MAX_HISTORY = 50;

const TONE_CLASS: Record<NonNullable<Line["tone"]>, string> = {
  muted: "text-[var(--ink-faint)]",
  brand: "text-[var(--brand)]",
  error: "text-[var(--seal)]",
};

// The prompt under the boot sequence: a real input running the commands in
// lib/terminal.ts. It is never focused on load (that would steal keys and
// scroll); the terminal focuses it when clicked.
export function TerminalShell({
  inputRef,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [value, setValue] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [entries]);

  const perform = (effect: Effect) => {
    switch (effect.kind) {
      case "scroll":
        inputRef.current?.blur();
        document.getElementById(effect.id)?.scrollIntoView({ block: "start" });
        break;
      case "open":
        window.open(effect.url, "_blank", "noopener,noreferrer");
        break;
      case "copy-email":
        navigator.clipboard.writeText(profile.email).catch(() => {
          window.location.href = profile.socials.email.url;
        });
        break;
      case "theme": {
        const rect = inputRef.current?.getBoundingClientRect();
        setDaypartMode(
          effect.mode,
          rect ? { x: rect.left + 8, y: rect.top + rect.height / 2 } : undefined,
        );
        break;
      }
      case "clear":
        setEntries([]);
        break;
    }
  };

  const submit = () => {
    const input = value;
    const trimmed = input.trim();
    const nextHistory = trimmed ? [...history, trimmed].slice(-MAX_HISTORY) : history;
    const result = runCommand(input, nextHistory);
    setHistory(nextHistory);
    setCursor(null);
    setValue("");
    if (result.effect?.kind !== "clear") {
      setEntries((prev) =>
        [...prev, { id: nextId.current++, input, lines: result.lines }].slice(-MAX_ENTRIES),
      );
    }
    if (result.effect) perform(result.effect);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "Tab" && value.trim()) {
      e.preventDefault();
      setValue(completeCommand(value));
    } else if (e.key === "ArrowUp" && history.length > 0) {
      e.preventDefault();
      const next = cursor === null ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setValue(history[next]);
    } else if (e.key === "ArrowDown" && cursor !== null) {
      e.preventDefault();
      const next = cursor + 1;
      if (next >= history.length) {
        setCursor(null);
        setValue("");
      } else {
        setCursor(next);
        setValue(history[next]);
      }
    } else if (e.key === "Escape") {
      inputRef.current?.blur();
    }
  };

  return (
    <div className="mt-6" style={{ animation: "fadeIn 0.4s ease both" }}>
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label="Terminal output"
        className="max-h-[38vh] overflow-y-auto"
      >
        {entries.map((entry) => (
          <div key={entry.id} className="mb-3">
            <div className="text-[12px] text-[var(--ink-faint)]">
              <span className="text-[var(--brand)]">❯ </span>
              {entry.input}
            </div>
            {entry.lines.map((line, i) => (
              <div
                key={i}
                className={`whitespace-pre-wrap break-words text-[13px] leading-[1.6] ${
                  line.tone ? TONE_CLASS[line.tone] : "text-[var(--ink-muted)]"
                }`}
              >
                {line.href ? (
                  <a
                    href={line.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-b border-dashed border-[rgba(8,145,178,0.3)] text-[var(--brand)] transition-colors hover:border-solid hover:border-[var(--brand)]"
                  >
                    {line.text}
                  </a>
                ) : (
                  line.text
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      <label className="flex items-center gap-2 border-b border-transparent pb-0.5 transition-colors focus-within:border-[rgba(8,145,178,0.35)]">
        <span aria-hidden className="text-[12px] text-[var(--brand)]">
          ❯
        </span>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setCursor(null);
          }}
          onKeyDown={onKeyDown}
          aria-label={copy.inputLabel}
          placeholder={copy.placeholder}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] caret-[var(--brand)] outline-none placeholder:text-[var(--ink-faint)] md:text-[12px]"
        />
      </label>
    </div>
  );
}
