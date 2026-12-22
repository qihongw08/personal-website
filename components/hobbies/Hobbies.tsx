import { Suspense } from "react";
import { Code2, Feather, Music } from "lucide-react";
import { hobbies } from "@/content/hobbies";
import { scanMedia } from "@/lib/media";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { FadeInWhenVisible } from "@/components/shared/FadeInWhenVisible";
import { MediaViewer } from "./MediaViewer";
import { TopPlayed } from "./TopPlayed";
import { LeagueCard } from "./LeagueCard";

export async function Hobbies() {
  const cardBase = "glass-card relative overflow-hidden rounded-xl p-6";

  const [badmintonMedia, hikingMedia, edmMedia, hackathonMedia] =
    await Promise.all([
      hobbies.badminton.enabled
        ? scanMedia(
            hobbies.badminton.mediaDir,
            hobbies.badminton.captions,
            hobbies.badminton.dates,
          )
        : [],
      scanMedia(
        hobbies.hiking.mediaDir,
        hobbies.hiking.captions,
        hobbies.hiking.dates,
      ),
      scanMedia(hobbies.edm.mediaDir, hobbies.edm.captions, hobbies.edm.dates),
      scanMedia(
        hobbies.hackathon.mediaDir,
        hobbies.hackathon.captions,
        hobbies.hackathon.dates,
      ),
    ]);

  return (
    <section
      id="hobbies"
      className="mx-auto max-w-[1100px] px-5 pt-20 pb-16 sm:px-6 md:px-10 md:pt-[140px] md:pb-[100px]"
    >
      <SectionHeader chapter="hobbies" />

      {/* Without Badminton, dense flow pulls Hiking + EDM up beside League.
          Grid placement lives on the reveal wrappers; cards fill them. */}
      <div
        data-dim-group
        className={`grid grid-cols-1 gap-3 md:grid-cols-4 ${hobbies.badminton.enabled ? "" : "md:grid-flow-dense"}`}
      >
        {/* League of Legends — 2x2 on md+, live Riot API */}
        <FadeInWhenVisible y={24} className="md:col-span-2 md:row-span-2">
          <Suspense
            fallback={
              <div className="glass-card h-full min-h-64 animate-pulse rounded-xl" />
            }
          >
            <LeagueCard />
          </Suspense>
        </FadeInWhenVisible>

        {/* Badminton — 2x2 on md+ */}
        {hobbies.badminton.enabled && (
          <FadeInWhenVisible y={24} delay={0.09} className="md:col-span-2 md:row-span-2">
            <div data-dim-item className={`${cardBase} glass-lift h-full !p-0`}>
              <div className="flex items-center gap-3 px-6 pt-5 pb-2">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{
                    background: "rgba(8,145,178,0.08)",
                    border: "1px solid rgba(8,145,178,0.15)",
                  }}
                >
                  <Feather size={14} className="text-[var(--brand)]" />
                </div>
                <h3 className="m-0 font-display text-[22px] font-bold text-[var(--ink)]">
                  {hobbies.badminton.title}
                </h3>
              </div>
              <div className="p-3 pt-0">
                <MediaViewer media={badmintonMedia} variant="wall" />
              </div>
            </div>
          </FadeInWhenVisible>
        )}

        {/* Hackathons — full width strip */}
        <FadeInWhenVisible y={24} delay={0.09} className="col-span-full">
          <div data-dim-item className={`${cardBase} h-full`}>
            <div className="mb-3 flex items-center gap-3">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{
                  background: "rgba(8,145,178,0.08)",
                  border: "1px solid rgba(8,145,178,0.15)",
                }}
              >
                <Code2 size={14} className="text-[var(--brand)]" />
              </div>
              <h3 className="m-0 font-display text-xl font-bold text-[var(--ink)]">
                {hobbies.hackathon.title}
              </h3>
            </div>
            {hackathonMedia.length > 0 && (
              <div className="mt-2">
                <MediaViewer media={hackathonMedia} variant="strip" />
              </div>
            )}
          </div>
        </FadeInWhenVisible>

        {/* Hiking */}
        <FadeInWhenVisible y={24} delay={0.09} className="md:col-span-2">
          <div data-dim-item className={`${cardBase} glass-lift h-full`}>
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="mb-2 font-mono text-[10px] tracking-[1px] text-[var(--ink-faint)]">
                  TRAIL_LOG
                </div>
                <h3 className="m-0 font-display text-xl font-bold text-[var(--ink)]">
                  {hobbies.hiking.title}
                </h3>
              </div>
              <div className="flex gap-4">
                {hobbies.hiking.stats.map((s) => (
                  <div key={s.label} className="sm:max-w-[220px] sm:text-right">
                    <div className="mb-0.5 font-mono text-[10px] tracking-[1.5px] text-[var(--ink-faint)]">
                      {s.label}
                    </div>
                    <div className="text-[13px] leading-snug font-semibold text-[var(--brand)]">
                      {s.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {hikingMedia.length > 0 && (
              <div className="mt-2">
                <MediaViewer media={hikingMedia} variant="strip" />
              </div>
            )}
          </div>
        </FadeInWhenVisible>

        {/* EDM */}
        <FadeInWhenVisible y={24} delay={0.18} className="md:col-span-2">
          <div data-dim-item className={`${cardBase} glass-lift h-full`}>
            <div className="mb-3 flex items-center gap-3">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{
                  background: "rgba(124,58,237,0.08)",
                  border: "1px solid rgba(124,58,237,0.15)",
                }}
              >
                <Music size={14} className="text-[var(--brand-purple)]" />
              </div>
              <h3 className="m-0 font-display text-xl font-bold text-[var(--ink)]">
                {hobbies.edm.title}
              </h3>
            </div>
            {edmMedia.length > 0 && (
              <div className="mt-3">
                <MediaViewer media={edmMedia} variant="strip" />
              </div>
            )}
          </div>
        </FadeInWhenVisible>

        {/* KuGou top played */}
        <FadeInWhenVisible y={24} className="col-span-full">
          <Suspense
            fallback={<div className="glass-card h-48 animate-pulse rounded-xl" />}
          >
            <TopPlayed />
          </Suspense>
        </FadeInWhenVisible>
      </div>
    </section>
  );
}
