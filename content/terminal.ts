// Copy for the hero terminal's shell (lib/terminal.ts runs the commands).
export const terminal = {
  inputLabel: "Terminal command",
  placeholder: "type help",
  help: [
    ["help", "list commands"],
    ["whoami", "who's behind this terminal"],
    ["ls [projects]", "chapters, or projects"],
    ["cd <chapter>", "jump to a chapter"],
    ["cat <file>", "about.txt · education.txt · skills.txt"],
    ["open <target>", "github · linkedin · email · a project"],
    ["projects", "things I've built"],
    ["experience", "places I've worked"],
    ["theme <mode>", "dawn · day · dusk · night · auto"],
    ["date", "the time in Brooklyn"],
    ["history · clear · echo", "the usual"],
  ] as Array<[string, string]>,
  whoamiRole: "Software engineer · CS + Business @ Northeastern",
  files: ["about.txt", "education.txt", "skills.txt"],
  emailCopied: "email copied to clipboard",
  emailFallback: "couldn't reach the clipboard; opening your mail app instead",
  opened: (label: string) => `opening ${label}…`,
  cdUsage: "usage: cd <chapter>  (about · career · projects · hobbies · friends)",
  catUsage: "usage: cat <file>  (about.txt · education.txt · skills.txt)",
  openUsage: "usage: open <github · linkedin · email · project>",
  themeUsage: "usage: theme <dawn · day · dusk · night · auto>",
  themeSet: (mode: string, resolved: string) =>
    mode === "auto" ? `theme → auto (${resolved} in Brooklyn)` : `theme → ${mode}`,
  noSuch: (kind: string, name: string) => `${kind}: ${name}: no such ${kind === "cd" ? "chapter" : "file"}`,
  unknownTarget: (name: string) => `open: ${name}: nothing to open`,
  notFound: (cmd: string) => `command not found: ${cmd} — try help`,
  sudoHire: [
    "[sudo] password for visitor: ••••••••",
    "access granted. email copied — let's talk.",
  ],
  sudo: "visitor is not in the sudoers file. this incident will be reported.",
  rmRf: "nice try.",
  exit: "there's no exit, only more chapters. try `cd projects`.",
};

// The footer's tmux-style status bar.
export const statusLine = {
  session: "portfolio",
  place: "brooklyn",
  lastPush: "last push",
};
