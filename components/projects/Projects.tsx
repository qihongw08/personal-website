import {
  projects,
  sortByStatus,
  type Project,
} from "@/content/projects";
import {
  type ActivityBuckets,
  aggregateFrom,
  computeActivity,
  getBatchedRepoStats,
  parseActivityRange,
} from "@/lib/github";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ProjectCard } from "./ProjectCard";

function activityFor(project: Project, datesISO: string[]): ActivityBuckets {
  const range = project.activityRange
    ? parseActivityRange(project.activityRange) ?? undefined
    : undefined;
  return computeActivity(datesISO, range);
}

export async function Projects() {
  const sorted = sortByStatus(projects);

  // Collect every repo referenced across all project cards into a flat list.
  const allRepos = sorted.flatMap((p) =>
    p.source.kind === "single"
      ? [{ owner: p.source.owner, repo: p.source.repo }]
      : p.source.repos,
  );

  // One GraphQL round-trip for everything. Cached via Next.js fetch cache.
  const stats = await getBatchedRepoStats(allRepos);

  const resolved = sorted.map((project) => {
    if (project.source.kind === "single") {
      const key = `${project.source.owner}/${project.source.repo}`;
      const s = stats.get(key);
      return {
        project,
        stats: {
          commits: s?.commits ?? 0,
          activity: activityFor(project, s?.recentCommitDatesISO ?? []),
        },
        linkUrl:
          s?.htmlUrl ??
          `https://github.com/${project.source.owner}/${project.source.repo}`,
      };
    }
    const agg = aggregateFrom(stats, project.source.repos);
    return {
      project,
      stats: {
        commits: agg.commits,
        activity: activityFor(project, agg.recentCommitDatesISO),
      },
      linkUrl: project.source.linkUrl,
    };
  });

  return (
    <section
      id="projects"
      className="mx-auto max-w-[1100px] px-5 pt-20 pb-16 sm:px-6 md:px-10 md:pt-[140px] md:pb-[100px]"
    >
      <SectionHeader chapter="projects" />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {resolved.map(({ project, stats, linkUrl }, i) => (
          // The right column rises from a little lower, so each pair settles
          // left to right as you scroll.
          <div
            key={project.name}
            className="scroll-rise h-full"
            style={{ "--rise": i % 2 ? "88px" : "48px" } as React.CSSProperties}
          >
            <ProjectCard project={project} stats={stats} linkUrl={linkUrl} />
          </div>
        ))}
      </div>
    </section>
  );
}
