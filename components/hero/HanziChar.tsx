"use client";

import { useEffect, useRef, useState } from "react";

// One character drawn from Hanzi Writer's brush-stroke data, which loads on
// first use (~10 KB gzipped); the stroke data is vendored in public/hanzi.
// Written stroke by stroke, or with `animate={false}` shown whole at once (so
// typed text can match a written name). It takes its size and colour from the
// surrounding text. If the library or the data fails to load, the character
// simply appears as text.
export function HanziChar({
  char,
  onDone = noop,
  animate = true,
}: {
  char: string;
  onDone?: () => void;
  animate?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const doneRef = useRef(onDone);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const finish = () => {
      if (!cancelled) doneRef.current();
    };
    const fail = () => {
      if (cancelled) return;
      setFallback(true);
      doneRef.current();
    };
    const style = window.getComputedStyle(el);
    const size = Math.round(parseFloat(style.fontSize));

    import("hanzi-writer")
      .then(({ default: HanziWriter }) => {
        if (cancelled) return;
        const writer = HanziWriter.create(el, char, {
          width: size,
          height: size,
          padding: 0,
          strokeColor: style.color,
          showOutline: false,
          showCharacter: !animate,
          strokeAnimationSpeed: 3.2,
          delayBetweenStrokes: 25,
          charDataLoader: (c, onLoad, onError) => {
            fetch(`/hanzi/${encodeURIComponent(c)}.json`)
              .then((r) => {
                if (!r.ok) throw new Error(`stroke data ${r.status}`);
                return r.json();
              })
              .then(onLoad)
              .catch(onError);
          },
          onLoadCharDataSuccess: animate ? undefined : finish,
          onLoadCharDataError: fail,
        });
        if (animate) writer.animateCharacter({ onComplete: finish });
      })
      .catch(fail);

    return () => {
      cancelled = true;
      el.replaceChildren();
    };
  }, [char, animate]);

  if (fallback) return <span>{char}</span>;
  // Its own compositor layer: the stroke animation repaints every frame, and
  // inside the terminal's frosted card each of those repaints otherwise
  // re-rendered the whole card and its backdrop blur (~100 ms frames).
  return (
    <span
      ref={ref}
      aria-hidden
      className="inline-block h-[1em] w-[1em] align-[-0.12em] [contain:strict] [will-change:transform]"
    />
  );
}

const noop = () => {};
