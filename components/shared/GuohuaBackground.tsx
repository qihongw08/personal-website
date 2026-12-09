import Image from "next/image";

// Guóhuà ink-wash backdrop: Huang Gongwang, "Dwelling in the Fuchun Mountains"
// (1350, public domain). The water waver, soft blur and fade are baked into the
// JPG by scripts/bake-background.py. Doing them live (SVG displacement + CSS
// filters on a full-screen fixed layer) was CPU-heavy, and every glass card's
// backdrop blur samples this layer on each scroll frame.
export function GuohuaBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <Image
        src="/backgrounds/background-baked.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      {/* Cream wash + vignette in one layer, so headers and body text read */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 30%, rgba(248,247,244,0.35) 100%), linear-gradient(180deg, rgba(248,247,244,0.55) 0%, rgba(248,247,244,0.35) 40%, rgba(248,247,244,0.55) 100%)",
        }}
      />
    </div>
  );
}
