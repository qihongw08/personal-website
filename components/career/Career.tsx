import Image from "next/image";
import { experience, type Experience } from "@/content/experience";
import { SectionHeader } from "@/components/shared/SectionHeader";

// The career spine as a dry-brush stroke in a 12×1000 box: the width swells
// and thins along its length, wobbles a little, and tapers at both ends.
// Deterministic, so server and client render the same path.
const BRUSH_PATH = (() => {
  const steps = 64;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = (i / steps) * 1000;
    const taper = Math.min(1, i / 5, (steps - i) / 5);
    const half =
      taper *
      (1.2 + 0.9 * Math.abs(Math.sin(i * 0.37 + 0.6)) + 0.35 * Math.sin(i * 1.7));
    const wobble = 0.7 * Math.sin(i * 0.21 + 1.3);
    left.push(`${(6 + wobble - half).toFixed(2)} ${y.toFixed(1)}`);
    right.push(`${(6 + wobble + half).toFixed(2)} ${y.toFixed(1)}`);
  }
  return `M${left.join(" L")} L${right.reverse().join(" L")} Z`;
})();

const STATUS_CLASS: Record<Experience["status"], string> = {
  Active: "border-[rgba(6,95,70,0.35)] bg-[rgba(6,95,70,0.08)] text-[#065f46]",
  Incoming:
    "border-[rgba(11,90,110,0.35)] bg-[rgba(11,90,110,0.08)] text-[var(--brand-ink)]",
  Archived: "",
};

// All motion here is CSS scroll timelines (see .career-* in globals.css): no
// state, no JS per frame, and the server-rendered markup is the end state.
export function Career() {
  return (
    <section
      id="career"
      className="relative mx-auto max-w-[1100px] overflow-x-clip px-5 pt-20 pb-16 sm:px-6 md:px-10 md:pt-[140px] md:pb-[100px]"
    >
      <SectionHeader chapter="career" />

      <div className="career-timeline relative">
        <div
          aria-hidden
          className="absolute top-0 bottom-0 left-[9px] w-px bg-[rgba(26,26,46,0.18)] lg:left-[219px]"
        />
        <div
          aria-hidden
          className="career-spine absolute top-0 bottom-0 left-[4px] w-[10px] overflow-hidden lg:left-[214px]"
        >
          <svg
            viewBox="0 0 12 1000"
            preserveAspectRatio="none"
            className="block h-full w-full"
          >
            <path d={BRUSH_PATH} fill="var(--brand)" />
          </svg>
        </div>

        <ol className="flex flex-col gap-12 md:gap-16">
          {experience.map((exp) => (
            <CareerEntry key={`${exp.company}-${exp.period}`} exp={exp} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function CareerEntry({ exp }: { exp: Experience }) {
  const year = exp.period.match(/\d{4}$/)?.[0];

  return (
    <li className="career-entry relative grid gap-4 pl-9 lg:grid-cols-[180px_1fr] lg:gap-20 lg:pl-0">
      {/* A hollow ring waits on the line; the ink dot lands in it as the
          brush arrives. */}
      <span
        aria-hidden
        className="absolute top-[14px] left-[2px] h-[15px] w-[15px] rounded-full border-2 border-[var(--brand-ink)] bg-[var(--surface)] lg:left-[212px]"
      >
        <span className="career-stamp absolute inset-[1px] block rounded-full bg-[var(--brand-ink)]" />
      </span>

      {/* On lg+ the date stays beside its card while the card scrolls by. */}
      <div className="lg:sticky lg:top-28 lg:self-start lg:text-right">
        {year && (
          <div
            aria-hidden
            className="font-display text-[32px] leading-[1.2] font-bold text-[var(--ink)] lg:text-[44px] lg:leading-none"
          >
            {year}
          </div>
        )}
        <div className="font-mono text-sm text-[var(--ink)] lg:mt-2">
          {exp.period}
        </div>
      </div>

      <div className="career-card origin-top">
        <article className="paper-card rounded-xl p-5 md:p-8">
          <div className="flex items-start gap-4">
            {exp.logo && (
              <div className="flex h-12 shrink-0 items-center overflow-hidden rounded-lg border border-[var(--paper-edge)] bg-white px-2">
                {/* Logos vary in shape, so the size comes from the file (0×0 +
                    sizes, Next's pattern for unknown dimensions). min-w-8
                    holds a square slot until it loads; sizes covers the
                    widest a logo can render. */}
                <Image
                  src={exp.logo}
                  alt=""
                  width={0}
                  height={0}
                  sizes="120px"
                  className="h-8 w-auto max-w-[120px] min-w-8 object-contain"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="m-0 font-display text-xl leading-tight font-bold text-[var(--ink)] md:text-[22px]">
                {exp.company}
              </h3>
              <p className="mt-1 text-base font-medium text-[var(--brand-ink)]">
                {exp.role}
              </p>
            </div>
            {exp.status !== "Archived" && (
              <span
                className={`shrink-0 rounded border px-2 py-0.5 font-mono text-xs ${STATUS_CLASS[exp.status]}`}
              >
                {exp.status}
              </span>
            )}
          </div>

          <p className="mt-5 max-w-[68ch] text-base leading-[1.65] text-[var(--ink)]">
            {exp.description}
          </p>
          <ul className="mt-3 flex max-w-[68ch] flex-col gap-2">
            {exp.bullets.map((b) => (
              <li
                key={b}
                className="relative pl-5 text-[15px] leading-[1.65] text-[var(--ink-muted)]"
              >
                <span
                  aria-hidden
                  className="absolute top-[0.75em] left-0 h-[2px] w-2.5 rounded-full bg-[var(--brand)]"
                />
                {b}
              </li>
            ))}
          </ul>
          <ul aria-label="Technologies" className="mt-5 flex flex-wrap gap-2">
            {exp.tags.map((t) => (
              <li
                key={t}
                className="rounded border border-[var(--paper-edge)] bg-[rgba(26,26,46,0.04)] px-2 py-1 font-mono text-xs text-[var(--ink-muted)]"
              >
                {t}
              </li>
            ))}
          </ul>
        </article>
      </div>
    </li>
  );
}
