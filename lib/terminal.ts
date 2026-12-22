import { chapters, type ChapterId } from "@/content/chapters";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projectLink, projects, type Project } from "@/content/projects";
import { terminal as copy } from "@/content/terminal";
import { BROOKLYN_TZ, DAYPARTS, isDaypartMode, resolveDaypart, type DaypartMode } from "./daypart";

export type Tone = "muted" | "brand" | "error";
export type Line = { text: string; tone?: Tone; href?: string };
// What the shell should do besides printing; the component carries it out.
export type Effect =
  | { kind: "scroll"; id: ChapterId }
  | { kind: "open"; url: string }
  | { kind: "copy-email" }
  | { kind: "theme"; mode: DaypartMode }
  | { kind: "clear" };
export type Result = { lines: Line[]; effect?: Effect };

export const COMMANDS = [
  "help",
  "whoami",
  "about",
  "ls",
  "cd",
  "cat",
  "open",
  "projects",
  "experience",
  "theme",
  "date",
  "history",
  "clear",
  "echo",
  "sudo",
  "rm",
  "exit",
] as const;

const CHAPTERS = chapters.filter((c) => c.id !== "home");
const slug = (p: Project) => p.name.toLowerCase();
const LINKS: Record<string, string> = {
  github: profile.socials.github.url,
  linkedin: profile.socials.linkedin.url,
};

function argOptions(cmd: string): string[] {
  switch (cmd) {
    case "cd":
      return CHAPTERS.map((c) => c.id);
    case "cat":
      return copy.files;
    case "open":
      return ["github", "linkedin", "email", ...projects.map(slug)];
    case "theme":
      return ["auto", ...DAYPARTS];
    case "ls":
      return ["projects"];
    case "sudo":
      return ["hire-me"];
    default:
      return [];
  }
}

function commonPrefix(words: string[]): string {
  if (words.length === 0) return "";
  let prefix = words[0];
  for (const w of words) while (!w.startsWith(prefix)) prefix = prefix.slice(0, -1);
  return prefix;
}

// Tab completion for the command name, then for its argument.
export function completeCommand(raw: string): string {
  const trailingSpace = /\s$/.test(raw);
  const parts = raw.trimStart().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return raw;
  if (parts.length === 1 && !trailingSpace) {
    const matches = COMMANDS.filter((c) => c.startsWith(parts[0].toLowerCase()));
    if (matches.length === 1) return `${matches[0]} `;
    return commonPrefix([...matches]) || raw;
  }
  const [cmd, ...rest] = parts;
  const partial = trailingSpace ? "" : rest.join(" ").toLowerCase();
  const matches = argOptions(cmd.toLowerCase()).filter((o) => o.startsWith(partial));
  if (matches.length === 0) return raw;
  return `${cmd} ${matches.length === 1 ? matches[0] : commonPrefix(matches)}`;
}

const brooklynNow = () =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: BROOKLYN_TZ,
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());

const usage = (text: string): Result => ({ lines: [{ text, tone: "muted" }] });

export function runCommand(raw: string, history: string[]): Result {
  const input = raw.trim();
  if (!input) return { lines: [] };
  const [name, ...args] = input.split(/\s+/);
  const cmd = name.toLowerCase();
  const arg = args.join(" ");
  const target = arg.toLowerCase().replace(/\/$/, "");

  switch (cmd) {
    case "help":
      return { lines: copy.help.map(([c, d]) => ({ text: `${c.padEnd(24)}${d}` })) };

    case "whoami":
    case "about":
      return {
        lines: [
          { text: `${profile.name.en} · ${profile.name.cn}`, tone: "brand" },
          { text: copy.whoamiRole },
          { text: profile.location, tone: "muted" },
          { text: `github.com/${profile.socials.github.handle}`, href: profile.socials.github.url },
          { text: `linkedin.com/in/${profile.socials.linkedin.handle}`, href: profile.socials.linkedin.url },
        ],
      };

    case "ls":
      if (target === "projects")
        return { lines: projects.map((p) => ({ text: `${slug(p)}/`, href: projectLink(p) })) };
      if (target === "~/connections")
        return {
          lines: Object.entries(profile.socials).map(([label, s]) => ({ text: `${label}/`, href: s.url })),
        };
      return { lines: [{ text: CHAPTERS.map((c) => `${c.id}/`).join("  ") }] };

    case "cd": {
      if (!target) return usage(copy.cdUsage);
      if (["~", "..", "/", "home"].includes(target))
        return { lines: [], effect: { kind: "scroll", id: "home" } };
      const chapter = CHAPTERS.find((c) => c.id === target);
      if (!chapter) return { lines: [{ text: copy.noSuch("cd", target), tone: "error" }] };
      return {
        lines: [{ text: `${chapter.numeral} ${chapter.title}`, tone: "muted" }],
        effect: { kind: "scroll", id: chapter.id },
      };
    }

    case "cat":
      if (!target) return usage(copy.catUsage);
      if (target === "about.txt") return { lines: [{ text: profile.bio.intro }] };
      if (target === "education.txt")
        return {
          lines: profile.education.map((e) => ({
            text: e.degree ? `${e.degree} @ ${e.school}, ${e.year}` : `${e.school}, ${e.year}`,
          })),
        };
      if (target === "skills.txt")
        return { lines: [{ text: profile.skills.map((s) => s.name).join(" · ") }] };
      return { lines: [{ text: copy.noSuch("cat", target), tone: "error" }] };

    case "open": {
      if (!target) return usage(copy.openUsage);
      if (target === "email" || target === "mail")
        return { lines: [{ text: copy.emailCopied, tone: "brand" }], effect: { kind: "copy-email" } };
      const project = projects.find((p) => slug(p) === target);
      const url = LINKS[target] ?? (project && projectLink(project));
      if (!url) return { lines: [{ text: copy.unknownTarget(target), tone: "error" }] };
      return { lines: [{ text: copy.opened(target), tone: "muted" }], effect: { kind: "open", url } };
    }

    case "projects":
      return {
        lines: projects.map((p) => ({
          text: `${p.name.padEnd(14)}${p.status.toLowerCase().padEnd(10)}${p.tags.slice(0, 3).join(", ")}`,
          href: projectLink(p),
        })),
      };

    case "experience":
      return {
        lines: experience.map((e) => ({ text: `${e.period.padEnd(26)}${e.role} @ ${e.company}` })),
      };

    case "theme":
      if (!isDaypartMode(target)) return usage(copy.themeUsage);
      return {
        lines: [{ text: copy.themeSet(target, resolveDaypart(target)), tone: "muted" }],
        effect: { kind: "theme", mode: target },
      };

    case "date":
      return { lines: [{ text: `${brooklynNow()} · Brooklyn, NY` }] };

    case "history":
      return {
        lines: history.map((h, i) => ({ text: `${String(i + 1).padStart(4)}  ${h}`, tone: "muted" })),
      };

    case "clear":
      return { lines: [], effect: { kind: "clear" } };

    case "echo":
      return { lines: [{ text: arg }] };

    case "sudo":
      if (target === "hire-me" || target === "hire me")
        return {
          lines: copy.sudoHire.map((text, i) => ({ text, tone: i === 0 ? "muted" : "brand" })),
          effect: { kind: "copy-email" },
        };
      return { lines: [{ text: copy.sudo, tone: "error" }] };

    case "rm":
      if (/-\w*r\w*/.test(arg)) return { lines: [{ text: copy.rmRf }] };
      return { lines: [{ text: copy.notFound(name), tone: "error" }] };

    case "exit":
      return { lines: [{ text: copy.exit, tone: "muted" }] };

    default:
      return { lines: [{ text: copy.notFound(name), tone: "error" }] };
  }
}
