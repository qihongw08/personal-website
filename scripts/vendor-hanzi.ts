// Vendors the stroke data the terminal's calligraphy needs (public/hanzi/):
// the greeting 你好我是 and the name 吴其鸿. Run with:
//   bun run scripts/vendor-hanzi.ts
// Glyph outlines come from hanzi-writer-data (Make Me a Hanzi, Arphic Public
// License); the license ships next to the vendored files.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const DATA = join(process.cwd(), "node_modules/hanzi-writer-data");
const OUT = join(process.cwd(), "public/hanzi");
const CHARS = Array.from("你好我是吴其鸿");

mkdirSync(OUT, { recursive: true });
for (const char of CHARS) {
  copyFileSync(join(DATA, `${char}.json`), join(OUT, `${char}.json`));
}
copyFileSync(join(DATA, "ARPHICPL.TXT"), join(OUT, "ARPHICPL.TXT"));

console.log(`vendored stroke data for ${CHARS.join("")}`);
