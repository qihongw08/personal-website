import { getImageProps } from "next/image";

// Portrait phones get a tall strip of the painting; a landscape image under
// object-cover there would show only a magnified corner.
const PHONE_MEDIA = "(max-width: 767px) and (orientation: portrait)";

// The wide painting is 3:2 in a box 125lvh tall, so object-cover renders it
// at least 187.5lvh wide.
const WIDE_SIZES = "(max-aspect-ratio: 15/8) 188vh, 100vw";

// The painting, taller than the viewport by the pan distance (--pan in
// globals.css) so the hanging-scroll pan never shows an edge. Rendered by the
// backdrop and again inside the lantern; both run the same scroll timeline,
// so they stay registered as they pan.
export function BackdropPainting({ priority = false }: { priority?: boolean }) {
  const {
    props: { srcSet: phoneSrcSet },
  } = getImageProps({
    src: "/backgrounds/backdrop-phone.jpg",
    alt: "",
    width: 1034,
    height: 2688,
    sizes: "100vw",
  });
  const { props: wide } = getImageProps({
    src: "/backgrounds/backdrop-wide.jpg",
    alt: "",
    width: 4032,
    height: 2688,
    sizes: WIDE_SIZES,
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : "auto",
  });

  return (
    <div className="hanging-scroll absolute inset-x-0 top-0">
      <picture>
        <source media={PHONE_MEDIA} srcSet={phoneSrcSet} sizes="100vw" />
        <img {...wide} alt="" className="absolute inset-0 h-full w-full object-cover" />
      </picture>
    </div>
  );
}
