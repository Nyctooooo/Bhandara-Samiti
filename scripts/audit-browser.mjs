import { chromium, webkit, firefox } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
const base = process.env.AUDIT_BASE_URL || "http://localhost:3100";
const out = process.env.AUDIT_OUT || "docs/audit-evidence";
await mkdir(out, { recursive: true });
const routes = process.env.AUDIT_ROUTES
  ? process.env.AUDIT_ROUTES.split(",")
  : [
      "/",
      "/bhandaras",
      "/regular-places",
      "/map",
      "/search",
      "/alerts",
      "/about",
      "/join",
      "/contact",
      "/report",
      "/privacy",
      "/terms",
      "/guidelines",
      "/auth/sign-in",
      "/forbidden",
      "/does-not-exist",
      "/bhandaras/meal-11111111-1111-4111-8111-111111111111",
    ];
const widths = [
  320, 360, 375, 390, 414, 430, 600, 767, 768, 769, 820, 1023, 1024, 1025, 1280,
  1440, 1920,
];
const all = [];
for (const [name, engine, options] of [
  ["chromium", chromium, {}],
  ["edge", chromium, { channel: "msedge" }],
  ["webkit", webkit, {}],
  ["firefox", firefox, {}],
]) {
  let browser;
  const run = {
    name,
    routes: [],
    errors: [],
    started: new Date().toISOString(),
  };
  try {
    browser = await engine.launch(options);
    const context = await browser.newContext({
      ignoreHTTPSErrors: base.startsWith("https://localhost:"),
    });
    const page = await context.newPage();
    page.on("pageerror", (e) =>
      run.errors.push({
        type: "pageerror",
        url: page.url(),
        message: e.message,
      }),
    );
    page.on("console", (m) => {
      if (m.type() === "error")
        run.errors.push({
          type: "console",
          url: page.url(),
          message: m.text(),
        });
    });
    page.on("requestfailed", (r) =>
      run.errors.push({
        type: "network",
        url: r.url(),
        message: r.failure()?.errorText,
      }),
    );
    await page.addInitScript(() => {
      window.auditVitals = { lcp: 0, cls: 0, events: [] };
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) window.auditVitals.lcp = e.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {}
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (!e.hadRecentInput) window.auditVitals.cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
      } catch {}
    });
    for (const route of routes) {
      await page.setViewportSize({ width: 1440, height: 900 });
      const r = await page.goto(base + route, { waitUntil: "networkidle" });
      const entry = {
        route,
        status: r.status(),
        headers: r.headers(),
        widths: [],
        axe: [],
        metadata: await page.evaluate(() => ({
          title: document.title,
          canonical: document.querySelector('link[rel="canonical"]')?.href,
          description: document.querySelector('meta[name="description"]')
            ?.content,
          ogImage: document.querySelector('meta[property="og:image"]')?.content,
          h1: document.querySelectorAll("h1").length,
          viewport: document.querySelector('meta[name="viewport"]')?.content,
        })),
        performance: await page.evaluate(() => ({
          vitals: window.auditVitals,
          navigation: performance.getEntriesByType("navigation").map((n) => ({
            ttfb: n.responseStart - n.requestStart,
            load: n.loadEventEnd,
            bytes: n.transferSize,
          })),
          resources: performance.getEntriesByType("resource").map((r) => ({
            url: r.name,
            bytes: r.transferSize,
            duration: r.duration,
          })),
        })),
      };
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        entry.widths.push(
          await page.evaluate(() => ({
            width: innerWidth,
            overflow: document.documentElement.scrollWidth > innerWidth,
            clipped: [
              ...document.querySelectorAll(
                "main input,main select,main textarea,main .btn,main h1,main h2",
              ),
            ]
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1);
              })
              .map((e) => ({
                tag: e.tagName,
                text: (e.textContent || e.getAttribute("name") || "").slice(
                  0,
                  90,
                ),
              })),
          })),
        );
        if ([320, 1440].includes(width)) {
          const a = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          entry.axe.push({
            width,
            violations: a.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              description: v.description,
              nodes: v.nodes.map((n) => ({
                target: n.target,
                summary: n.failureSummary,
              })),
            })),
          });
        }
      }
      if (
        name === "chromium" &&
        ["/", "/contact", "/auth/sign-in", "/map"].includes(route)
      ) {
        for (const width of [390, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          await page.screenshot({
            path: `${out}/${route.replaceAll("/", "_") || "home"}-${width}.png`,
            fullPage: true,
          });
        }
      }
      if (route === "/") {
        await page.setViewportSize({ width: 844, height: 390 });
        entry.landscape = await page.evaluate(() => ({
          width: innerWidth,
          height: innerHeight,
          overflow: document.documentElement.scrollWidth > innerWidth,
        }));
        await page.locator(".motion-control").click();
        entry.motion = await page.locator("html").getAttribute("data-motion");
      }
      run.routes.push(entry);
      console.log(
        `${name} ${route}: ${r.status()}, overflow ${entry.widths.filter((x) => x.overflow).length}, axe ${entry.axe.reduce((n, x) => n + x.violations.length, 0)}`,
      );
    }
    run.guards = [];
    for (const route of [
      "/alerts",
      "/contributor",
      "/contributor/new",
      "/contributor/profile",
      "/contributor/apply",
      "/contributor/listings/11111111-1111-4111-8111-111111111111",
      "/samiti-hq",
      "/samiti-hq/bhandaras",
      "/samiti-hq/contributors",
      "/samiti-hq/reports",
      "/samiti-hq/messages",
      "/samiti-hq/audit",
      "/samiti-hq/settings",
      "/auth/mfa",
    ]) {
      const r = await page.goto(base + route);
      run.guards.push({
        route,
        status: r?.status() ?? null,
        finalUrl: page.url(),
      });
    }
  } catch (e) {
    run.failure = String(e);
    console.log(name + " failed: " + String(e).slice(0, 300));
  } finally {
    await browser?.close();
    all.push(run);
    await writeFile(
      `${out}/browser.json`,
      JSON.stringify({ base, widths, runs: all }, null, 2),
    );
  }
}
