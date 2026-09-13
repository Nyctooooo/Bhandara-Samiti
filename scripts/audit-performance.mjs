import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch();
const results = [];
for (const mobile of [false, true]) {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  await page.bringToFront();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (mobile) {
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: 200000,
      uploadThroughput: 93750,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.addInitScript(() => {
    window.qaPerf = {
      lcp: [],
      cls: [],
      shifts: [],
      events: [],
      supported: PerformanceObserver.supportedEntryTypes,
    };
    for (const type of ["largest-contentful-paint", "layout-shift", "event"]) {
      try {
        const o = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (type === "largest-contentful-paint")
              window.qaPerf.lcp.push({ startTime: e.startTime, size: e.size });
            if (type === "layout-shift" && !e.hadRecentInput) {
              window.qaPerf.cls.push(e.value);
              window.qaPerf.shifts.push({
                time: e.startTime,
                value: e.value,
                sources: e.sources?.map((s) => ({
                  tag: s.node?.tagName,
                  className: s.node?.className,
                  previous: s.previousRect,
                  current: s.currentRect,
                })),
              });
            }
            if (type === "event")
              window.qaPerf.events.push({
                duration: e.duration,
                interactionId: e.interactionId,
              });
          }
        });
        o.observe({ type, buffered: true, durationThreshold: 16 });
      } catch (e) {
        window.qaPerf.error = String(e);
      }
    }
  });
  await page.goto("https://localhost:3143/", { waitUntil: "networkidle" });
  await page.screenshot({
    path: `docs/audit-evidence/performance-${mobile ? "mobile" : "desktop"}.png`,
  });
  await page
    .getByRole("link", { name: "Choose campus / area", exact: true })
    .click();
  await page.locator("input[name=q]").fill("Community meal");
  // Bounded observation window for paint/layout/event delivery, not an assertion retry.
  await page.waitForTimeout(3000);
  results.push(
    await page.evaluate(
      (mobile) => ({
        profile: mobile
          ? "390px,150ms RTT,1.6Mbps,4x CPU"
          : "1440px unthrottled",
        visibility: document.visibilityState,
        ...window.qaPerf,
        ttfb: performance.getEntriesByType("navigation")[0].responseStart,
        resources: performance
          .getEntriesByType("resource")
          .map((e) => ({ name: e.name, bytes: e.transferSize })),
        note: "Single cold local lab sample with unavailable backend. Event duration is not field INP.",
      }),
      mobile,
    ),
  );
  await context.close();
}
await browser.close();
await writeFile(
  "docs/audit-evidence/performance-retest.json",
  JSON.stringify(results, null, 2),
);
console.log(
  JSON.stringify(
    results.map((r) => ({
      profile: r.profile,
      visibility: r.visibility,
      lcp: r.lcp,
      cls: r.cls,
      eventCount: r.events.length,
      ttfb: r.ttfb,
    })),
    null,
    2,
  ),
);
