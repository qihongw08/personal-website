// Performance harness for the budgets in
// docs/superpowers/specs/2026-12-22-handscroll-ui-upgrade-design.md.
//
// Needs the ego-browser CLI and a production server:
//   bun run build && bun run start -- -p 3001
//   ego-browser nodejs < scripts/perf/measure.mjs
// then close its tab (ego-browser wants that in a separate run):
//   ego-browser nodejs -e 'await (await useTaskSpace("perf harness")).finish({ keep: [] })'
//
// ego-browser scripts can't read env vars, so the target is set here.
/* global listTaskSpaces, claimTaskSpace, useTaskSpace, createTaskSpace */
const URL = "http://localhost:3001/";
const SPACE = "perf harness";
// Phone paint times depend on the measuring machine and the browser's
// injected extensions (one ego-browser extension's 4 MB content script costs
// ~1.5 s before first paint when its compile cache is cold). So phone LCP is
// judged against a baseline measured in the same session; set it from a run
// of the unchanged branch. TBT and CLS stay absolute.
// 2026-12-22, branch handscroll-ui-upgrade before Phase 1: phone LCP runs
// 848 / 2808 / 2796 ms (median 2796), TBT 0, CLS 0.0145; desktop scroll p95
// 8.8 ms and pointer sweep p95 8.5 ms at an 8.3 ms refresh.
const BASELINE_PHONE_LCP = 2796;
// Blocked in the measurement tab only, to cut that noise.
const BLOCKED = ["*contentScriptMain.js*"];

const OBSERVERS = `
  window.__perf = { longtasks: [], lcp: [], cls: 0 };
  const po = (type, fn) => { try { new PerformanceObserver(l => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch (e) {} };
  po('longtask', e => window.__perf.longtasks.push({ s: e.startTime, d: e.duration }));
  po('largest-contentful-paint', e => window.__perf.lcp.push(e.startTime));
  po('layout-shift', e => { if (!e.hadRecentInput) window.__perf.cls += e.value; });
`;

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

const entry = (await listTaskSpaces()).find((s) => s.name === SPACE);
const task = entry
  ? entry.ownership === "user"
    ? await claimTaskSpace(SPACE)
    : // eslint-disable-next-line react-hooks/rules-of-hooks -- ego-browser API, not a React hook
      await useTaskSpace(SPACE)
  : await createTaskSpace(SPACE);
const page = task.page("p1");

const readLoad = () =>
  page.evaluate(() => {
    const paint = performance.getEntriesByType("paint").find((p) => p.name === "first-contentful-paint");
    const fcp = paint ? paint.startTime : 0;
    const p = window.__perf || { longtasks: [], lcp: [], cls: 0 };
    return {
      fcp: Math.round(fcp),
      lcp: Math.round(p.lcp.at(-1) || 0),
      cls: +p.cls.toFixed(4),
      tbt: Math.round(p.longtasks.filter((t) => t.s >= fcp).reduce((a, t) => a + Math.max(0, t.d - 50), 0)),
      load: Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd),
    };
  });

// Frame intervals while `drive` runs, plus the display's own refresh interval.
const frames = async (drive) => {
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    window.__frameLoop = true;
    const tick = (t) => {
      window.__frames.push(t - last);
      last = t;
      if (window.__frameLoop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await drive();
  return page.evaluate(() => {
    window.__frameLoop = false;
    const f = window.__frames.slice(2).sort((a, b) => a - b);
    const q = (x) => +f[Math.min(f.length - 1, Math.floor(f.length * x))].toFixed(1);
    return { frames: f.length, p50: q(0.5), p95: q(0.95), over33pct: +((100 * f.filter((x) => x > 33.4).length) / f.length).toFixed(1) };
  });
};

const result = {};
try {
  await page.cdp("Page.addScriptToEvaluateOnNewDocument", { source: OBSERVERS });

  // Warm the image optimizer for phone-sized variants, unthrottled.
  await page.cdp("Emulation.setDeviceMetricsOverride", { width: 412, height: 823, deviceScaleFactor: 1.75, mobile: true });
  await page.cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await page.goto(URL, { timeout: 60000 });
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 150));
    }
    await new Promise((r) => setTimeout(r, 2000));
  });

  // Phone: 4x CPU, 150 ms RTT, 1.6 Mbps, cold cache, median of three.
  await page.cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.cdp("Network.enable");
  await page.cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 209715, uploadThroughput: 96000 });
  await page.cdp("Network.setCacheDisabled", { cacheDisabled: true });
  await page.cdp("Network.setBlockedURLs", { urls: BLOCKED });
  const phone = [];
  for (let i = 0; i < 3; i++) {
    await page.goto(URL, { timeout: 90000 });
    await page.waitForFunction(() => performance.now() > 20000, undefined, { timeout: 40000 });
    phone.push(await readLoad());
  }
  result.phone = {
    fcp: median(phone.map((r) => r.fcp)),
    lcp: median(phone.map((r) => r.lcp)),
    tbt: median(phone.map((r) => r.tbt)),
    cls: median(phone.map((r) => r.cls)),
    load: median(phone.map((r) => r.load)),
    runs: phone,
  };

  // Desktop: 1440x900 @2x, unthrottled.
  await page.cdp("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.cdp("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await page.cdp("Emulation.setTouchEmulationEnabled", { enabled: false });
  await page.cdp("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await page.goto(URL);
  await page.waitForFunction(() => performance.now() > 9000, undefined, { timeout: 20000 });
  result.desktop = await readLoad();
  await page.cdp("Network.setCacheDisabled", { cacheDisabled: false });

  await page.evaluate(() => window.scrollTo(0, 0));
  const idle = await frames(() => page.evaluate(() => new Promise((r) => setTimeout(r, 1000))));
  result.refreshMs = idle.p50;

  await page.mouse.move(720, 450);
  result.scroll = await frames(async () => {
    for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 220, { label: "scroll the page" });
  });

  // Cursor sweep over the About section (cards + open backdrop).
  await page.evaluate(() => document.getElementById("about")?.scrollIntoView());
  await page.evaluate(() => new Promise((r) => setTimeout(r, 800)));
  result.pointer = await frames(async () => {
    for (let pass = 0; pass < 3; pass++) {
      for (let x = 60; x <= 1380; x += 40) await page.mouse.move(x, 300 + pass * 180);
    }
  });

  const r = result.refreshMs;
  result.budgets = {
    phoneLcp: BASELINE_PHONE_LCP === null ? result.phone.lcp <= 1300 : result.phone.lcp <= BASELINE_PHONE_LCP * 1.1,
    phoneTbt: result.phone.tbt <= 50,
    phoneCls: result.phone.cls <= 0.02,
    scrollP95: result.scroll.p95 <= 1.5 * r,
    scrollJank: result.scroll.over33pct <= 1,
    pointerP95: result.pointer.p95 <= 1.5 * r,
  };
} finally {
  await page.cdp("Network.setBlockedURLs", { urls: [] }).catch(() => {});
  await page.cdp("Emulation.setCPUThrottlingRate", { rate: 1 }).catch(() => {});
  await page.cdp("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }).catch(() => {});
  await page.cdp("Network.setCacheDisabled", { cacheDisabled: false }).catch(() => {});
  await page.cdp("Emulation.setTouchEmulationEnabled", { enabled: false }).catch(() => {});
  await page.cdp("Emulation.clearDeviceMetricsOverride").catch(() => {});
}
console.log(JSON.stringify(result, null, 1));
