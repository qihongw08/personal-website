import Image from "next/image";

const BACKDROP_SRC = "/backgrounds/background-baked.jpg";

// The painting, 18vw wider than its container so the handscroll drift
// (globals.css) never shows an edge. Rendered by the backdrop and again
// inside the lantern; both run the same scroll timeline, so they stay
// registered as they drift.
export function BackdropPainting({ priority = false }: { priority?: boolean }) {
  return (
    <div className="handscroll-drift absolute inset-y-0 right-0 w-[calc(100%+18vw)]">
      <Image
        src={BACKDROP_SRC}
        alt=""
        fill
        priority={priority}
        sizes="118vw"
        className="object-cover"
      />
    </div>
  );
}
