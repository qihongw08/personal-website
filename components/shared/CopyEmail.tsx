"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const COPIED_MS = 1600;

// Copies the address instead of opening a mail client, and says so: the
// label flips to `copiedLabel` for a moment. Both labels share one grid
// cell, so the button never changes width. If the clipboard is blocked it
// falls back to mailto.
export function CopyEmail({
  email,
  copiedLabel = "Copied",
  className,
  children,
}: {
  email: string;
  copiedLabel?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      window.location.href = `mailto:${email}`;
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy email address ${email}`}
        className={cn("cursor-copy text-left", className)}
      >
        <span className="grid min-w-0">
          <span
            aria-hidden
            className={cn(
              "col-start-1 row-start-1 min-w-0 transition-opacity duration-200",
              copied && "opacity-0",
            )}
          >
            {children ?? email}
          </span>
          <span
            aria-hidden
            className={cn(
              "col-start-1 row-start-1 text-[var(--brand-ink)] transition-opacity duration-200",
              !copied && "opacity-0",
            )}
          >
            {copiedLabel}
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Email address copied" : ""}
      </span>
    </>
  );
}
