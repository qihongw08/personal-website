// Time of day in Brooklyn tints the backdrop (dawn rose, day as-is, dusk
// amber, night ink blue); visitors can pin one. The tint itself lives in
// globals.css under html[data-daypart].
export const DAYPARTS = ["dawn", "day", "dusk", "night"] as const;
export type Daypart = (typeof DAYPARTS)[number];
export type DaypartMode = Daypart | "auto";

const STORAGE_KEY = "daypart";
export const BROOKLYN_TZ = "America/New_York";

export function isDaypartMode(value: unknown): value is DaypartMode {
  return value === "auto" || DAYPARTS.includes(value as Daypart);
}

export function brooklynHour(now = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: BROOKLYN_TZ,
      hour: "numeric",
      hourCycle: "h23",
    }).format(now),
  );
}

export function daypartForHour(hour: number): Daypart {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}

export function storedDaypartMode(): DaypartMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isDaypartMode(value) ? value : "auto";
  } catch {
    return "auto";
  }
}

export function resolveDaypart(mode: DaypartMode): Daypart {
  return mode === "auto" ? daypartForHour(brooklynHour()) : mode;
}

// Pins (or un-pins, with "auto") the tint. A visible change spreads like ink
// from `origin` through a View Transition; reduced motion, unsupported
// browsers and no-op changes just swap.
export function setDaypartMode(
  mode: DaypartMode,
  origin?: { x: number; y: number },
): Daypart {
  try {
    if (mode === "auto") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, mode);
  } catch {}
  const root = document.documentElement;
  const next = resolveDaypart(mode);
  const apply = () => {
    root.dataset.daypart = next;
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduce || root.dataset.daypart === next) {
    apply();
    return next;
  }
  root.style.setProperty("--vt-x", `${origin?.x ?? window.innerWidth / 2}px`);
  root.style.setProperty("--vt-y", `${origin?.y ?? window.innerHeight / 2}px`);
  document.startViewTransition(apply);
  return next;
}

// Runs in <head> before first paint so the right tint is there from the
// start. Mirrors daypartForHour and the storage key above.
export const DAYPART_BOOT_SCRIPT = `(function(){try{var m=localStorage.getItem("${STORAGE_KEY}");var h=+new Intl.DateTimeFormat("en-US",{timeZone:"${BROOKLYN_TZ}",hour:"numeric",hourCycle:"h23"}).format(new Date());var a=h>=5&&h<8?"dawn":h>=8&&h<17?"day":h>=17&&h<20?"dusk":"night";document.documentElement.dataset.daypart=["dawn","day","dusk","night"].indexOf(m)>-1?m:a}catch(e){}})();`;
