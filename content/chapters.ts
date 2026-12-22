// The page reads as a handscroll: each section is a chapter with a numeral.
// Order here is page order; ids match the <section id> of each section.
export type ChapterId =
  | "home"
  | "about"
  | "career"
  | "projects"
  | "hobbies"
  | "friends";

export type Chapter = {
  id: ChapterId;
  numeral: string;
  nav: string;
  title: string;
};

export const chapters: Chapter[] = [
  { id: "home", numeral: "序", nav: "Home", title: "Home" },
  { id: "about", numeral: "一", nav: "About", title: "About Me" },
  { id: "career", numeral: "二", nav: "Career", title: "Career" },
  { id: "projects", numeral: "三", nav: "Projects", title: "Projects" },
  { id: "hobbies", numeral: "四", nav: "Hobbies", title: "Hobbies" },
  { id: "friends", numeral: "五", nav: "Friends", title: "Friends" },
];

export function getChapter(id: ChapterId): Chapter {
  const chapter = chapters.find((c) => c.id === id);
  if (!chapter) throw new Error(`Unknown chapter: ${id}`);
  return chapter;
}
