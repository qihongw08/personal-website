import { BackdropPainting } from "./BackdropPainting";
import { BackdropLantern } from "./BackdropLantern";

// Cream wash + vignette in one layer, so headers and body text read.
const WASH =
  "radial-gradient(ellipse at center, transparent 30%, rgba(248,247,244,0.35) 100%), linear-gradient(180deg, rgba(248,247,244,0.55) 0%, rgba(248,247,244,0.35) 40%, rgba(248,247,244,0.55) 100%)";

// Ink-landscape backdrop. The fade is baked into the JPGs by
// scripts/bake-background.py rather than applied as a live filter: every glass
// card's backdrop blur samples this layer on each scroll frame.
export function GuohuaBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <BackdropPainting priority />
      <div className="backdrop-wash absolute inset-0" style={{ background: WASH }} />
      <BackdropLantern />
    </div>
  );
}
