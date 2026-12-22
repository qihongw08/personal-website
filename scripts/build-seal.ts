// Builds the 其鸿 seal (public/seal-qihong.svg) and vendors the stroke data
// the terminal's calligraphy needs (public/hanzi/). Run with:
//   bun run scripts/build-seal.ts
// Glyph outlines come from hanzi-writer-data (Make Me a Hanzi, Arphic Public
// License); the license ships next to the vendored files.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DATA = join(process.cwd(), "node_modules/hanzi-writer-data");
const PUBLIC = join(process.cwd(), "public");

// Keep in step with --seal in app/globals.css (an <img> can't read CSS vars).
const SEAL_RED = "#b8322a";

type CharData = { strokes: string[] };
const load = (char: string): CharData =>
  JSON.parse(readFileSync(join(DATA, `${char}.json`), "utf8")) as CharData;

// Make Me a Hanzi draws on a 1024 grid with y pointing up and the baseline
// at 900, so each glyph is flipped into SVG space, then squeezed into its
// column (seal script reads tall and narrow).
function glyph(char: string, x: number, y: number, w: number, h: number) {
  const paths = load(char)
    .strokes.map((d) => `<path d="${d}"/>`)
    .join("");
  return `<g transform="translate(${x} ${y}) scale(${w / 1024} ${h / 1024}) translate(0 900) scale(1 -1)">${paths}</g>`;
}

// 白文 (relief cut): the characters are holes in the red. Read right to left,
// so 其 takes the right column and 鸿 the left.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<filter id="rough" x="-6%" y="-6%" width="112%" height="112%">
<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="11" result="warp"/>
<feDisplacementMap in="SourceGraphic" in2="warp" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="rough"/>
<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="5" result="grain"/>
<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4 3.9" result="speckle"/>
<feComposite in="rough" in2="speckle" operator="in"/>
</filter>
<mask id="cut">
<rect width="100" height="100" fill="#fff"/>
<g fill="#000" stroke="#000" stroke-width="44" stroke-linejoin="round">${glyph("其", 51, 8, 40, 84)}${glyph("鸿", 9, 8, 40, 84)}</g>
</mask>
</defs>
<g filter="url(#rough)"><rect x="3" y="3" width="94" height="94" rx="5" fill="${SEAL_RED}" mask="url(#cut)"/></g>
</svg>
`;
writeFileSync(join(PUBLIC, "seal-qihong.svg"), svg);

mkdirSync(join(PUBLIC, "hanzi"), { recursive: true });
for (const char of ["吴", "其", "鸿"]) {
  copyFileSync(join(DATA, `${char}.json`), join(PUBLIC, "hanzi", `${char}.json`));
}
copyFileSync(join(DATA, "ARPHICPL.TXT"), join(PUBLIC, "hanzi", "ARPHICPL.TXT"));

console.log(`seal: ${svg.length} bytes; vendored 吴其鸿 stroke data`);
