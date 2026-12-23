"use client";

import { useId, useState } from "react";
import { motion } from "motion/react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { LolRankSnapshot } from "@/content/lol";
import { tierColor } from "@/lib/riot";
import { TierEmblem } from "./TierEmblem";

const DEFAULT_VISIBLE = 5;

export function RankHistoryTable({
  history,
}: {
  history: LolRankSnapshot[];
}) {
  const [expanded, setExpanded] = useState(false);
  const rowsId = useId();
  if (history.length === 0) return null;

  const visible = expanded ? history : history.slice(0, DEFAULT_VISIBLE);
  const canToggle = history.length > DEFAULT_VISIBLE;

  return (
    <div className="mt-4">
      <div
        id={`${rowsId}-label`}
        className="mb-2 font-mono text-[10px] tracking-[1.5px] text-[var(--ink-faint)]"
      >
        PREVIOUS SEASONS
      </div>
      <div role="table" aria-labelledby={`${rowsId}-label`}>
        <div
          role="row"
          className="grid items-center gap-3 pb-1.5"
          style={{
            gridTemplateColumns: "96px 1fr auto",
          }}
        >
          <span
            role="columnheader"
            className="font-mono text-[10px] tracking-[1.5px] text-[var(--ink-faint)]"
          >
            SEASON
          </span>
          <span
            role="columnheader"
            className="font-mono text-[10px] tracking-[1.5px] text-[var(--ink-faint)]"
          >
            TIER
          </span>
          <span
            role="columnheader"
            className="text-right font-mono text-[10px] tracking-[1.5px] text-[var(--ink-faint)]"
          >
            LP
          </span>
        </div>
        <div role="rowgroup" id={rowsId}>
          {visible.map((h, i) => {
            const tier = h.rank.split(" ")[0]?.toUpperCase() ?? "UNRANKED";
            const color = tierColor(tier);
            return (
              <motion.div
                key={`${h.season}-${h.queue ?? ""}-${i}`}
                role="row"
                // Rows revealed by "Show all" fade in one after another.
                initial={i < DEFAULT_VISIBLE ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: 0.25,
                  delay: Math.max(0, i - DEFAULT_VISIBLE) * 0.03,
                }}
                className="grid items-center gap-3 py-1.5"
                style={{
                  gridTemplateColumns: "96px 1fr auto",
                }}
              >
                <span role="cell" className="justify-self-start">
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-muted)]"
                    style={{ background: "rgba(26,26,46,0.08)" }}
                  >
                    {h.season}
                  </span>
                </span>
                <div role="cell" className="flex items-center gap-2">
                  <TierEmblem color={color} size={18} />
                  <span className="text-[12px] text-[var(--ink)]">{h.rank}</span>
                  {h.queue && (
                    <span className="ml-1 font-mono text-[10px] text-[var(--ink-faint)]">
                      {h.queue}
                    </span>
                  )}
                </div>
                <span
                  role="cell"
                  className="text-right font-mono text-[11px] text-[var(--ink-muted)]"
                >
                  {h.lp ?? ""}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>
      {canToggle && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={rowsId}
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 flex w-full items-center justify-center gap-1 rounded-md py-1.5 font-mono text-[10px] tracking-[1px] text-[var(--ink-muted)] transition-colors hover:bg-[rgba(0,0,0,0.04)] hover:text-[var(--ink)]"
        >
          {expanded ? (
            <>
              Show less <ChevronUp size={12} />
            </>
          ) : (
            <>
              Show all {history.length} seasons <ChevronDown size={12} />
            </>
          )}
        </button>
      )}
    </div>
  );
}
