import { Suspense } from "react";
import { ArrowUp } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/about/About";
import { Career } from "@/components/career/Career";
import { Projects } from "@/components/projects/Projects";
import { Hobbies } from "@/components/hobbies/Hobbies";
import { Friends } from "@/components/friends/Friends";
import { DashedLink, dashedLinkClass } from "@/components/shared/DashedLink";
import { CopyEmail } from "@/components/shared/CopyEmail";
import { CardSpotlight } from "@/components/shared/CardSpotlight";
import { CommandPalette } from "@/components/CommandPalette";
import { StatusLine } from "@/components/StatusLine";
import { DaypartSync } from "@/components/StatusClock";
import { profile } from "@/content/profile";

export const revalidate = 3600;

// Skeletons carry the section id so nav links and the active-section
// highlight work while the real section is still streaming in.
function ProjectsSkeleton() {
  return (
    <section
      id="projects"
      aria-busy="true"
      className="mx-auto max-w-[1100px] px-5 pt-20 pb-16 sm:px-6 md:px-10 md:pt-[140px] md:pb-[100px]"
    >
      <div className="mb-8 h-7 w-28 animate-pulse rounded bg-[var(--glass-bg)]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="glass-card h-56 animate-pulse rounded-xl" />
        ))}
      </div>
    </section>
  );
}

function HobbiesSkeleton() {
  return (
    <section
      id="hobbies"
      aria-busy="true"
      className="mx-auto max-w-[1100px] px-5 pt-20 pb-16 sm:px-6 md:px-10 md:pt-[140px] md:pb-[100px]"
    >
      <div className="mb-8 h-7 w-24 animate-pulse rounded bg-[var(--glass-bg)]" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="glass-card h-64 animate-pulse rounded-xl md:col-span-2 md:row-span-2" />
        <div className="glass-card h-64 animate-pulse rounded-xl md:col-span-2 md:row-span-2" />
        <div className="glass-card col-span-full h-32 animate-pulse rounded-xl" />
        <div className="glass-card h-32 animate-pulse rounded-xl md:col-span-2" />
        <div className="glass-card h-32 animate-pulse rounded-xl md:col-span-2" />
        <div className="glass-card col-span-full h-40 animate-pulse rounded-xl" />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Navigation />
      <CardSpotlight />
      <CommandPalette />
      <DaypartSync />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <About />
        <Career />
        <Suspense fallback={<ProjectsSkeleton />}>
          <Projects />
        </Suspense>
        <Suspense fallback={<HobbiesSkeleton />}>
          <Hobbies />
        </Suspense>
        <Friends />
      </main>
      <footer className="border-t border-[var(--glass-border)] px-5 py-10 sm:px-6 md:px-10 md:py-[60px]">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-5 md:flex-row md:justify-between">
          <div className="text-[13px] text-[var(--ink-faint)]">
            Built by {profile.name.en} & Claude Opus 4.6
          </div>
          <div className="flex items-center gap-6">
            <ul className="flex items-center gap-5 font-mono text-[13px]">
              {Object.entries(profile.socials).map(([label, social]) => (
                <li key={label}>
                  {label === "email" ? (
                    <CopyEmail
                      email={profile.email}
                      copiedLabel="copied/"
                      className={dashedLinkClass}
                    >
                      {label}/
                    </CopyEmail>
                  ) : (
                    <DashedLink href={social.url}>{label}/</DashedLink>
                  )}
                </li>
              ))}
            </ul>
            <a
              href="#home"
              className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-[1.5px] text-[var(--ink-faint)] transition-colors duration-200 hover:text-[var(--brand)]"
            >
              <ArrowUp size={12} aria-hidden />
              Top
            </a>
          </div>
        </div>
        <Suspense fallback={null}>
          <StatusLine />
        </Suspense>
      </footer>
    </>
  );
}
