import { chromium, webkit } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const base = "https://localhost:3143";
const result = { time: new Date().toISOString(), runs: [] };
for (const [name, engine] of [
  ["chromium", chromium],
  ["webkit", webkit],
]) {
  const browser = await engine.launch();
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  const run = { name };
  await page.goto(base, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  run.skipFocus = await page
    .getByRole("link", { name: "Skip to content" })
    .evaluate((e) => e === document.activeElement);
  await page.keyboard.press("Enter");
  run.skipTarget = await page.evaluate(() => location.hash);
  await page.getByText("Menu", { exact: true }).click();
  run.menuVisible = await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .isVisible();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Contribute →" })
    .click();
  await page.waitForURL("**/join");
  run.menuNavigation = true;
  await page.goto(base + "/?audit=location", { waitUntil: "networkidle" });
  await context.setOffline(true);
  await page.evaluate(
    () =>
      (navigator.geolocation.getCurrentPosition = (_success, error) =>
        error({ code: 1, message: "Audit denied permission" })),
  );
  await page
    .getByRole("button", { name: "Find food near me →", exact: true })
    .click();
  run.locationDenial = await page
    .getByRole("status")
    .filter({ hasText: "Location wasn’t shared" })
    .isVisible();
  await context.setOffline(false);
  const payload = '<img src=x onerror="window.auditXss=1">';
  await page.goto(base + "/bhandaras?q=" + encodeURIComponent(payload), {
    waitUntil: "networkidle",
  });
  run.searchEscapesMarkup =
    (await page.getByRole("search").locator("input[name=q]").inputValue()) ===
      payload &&
    (await page.evaluate(
      () => !window.auditXss && !document.querySelector('main img[src="x"]'),
    ));
  await page.goto(base + "/contact", { waitUntil: "networkidle" });
  await page
    .getByRole("textbox", { name: "Name", exact: false })
    .first()
    .fill("");
  run.requiredValidation = await page
    .locator("form")
    .last()
    .evaluate((f) => f.checkValidity() === false);
  run.missingCaptchaDisabled = await page
    .getByRole("button", { name: "Send message →" })
    .isDisabled();
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  run.reducedMotion = await page
    .locator(".mobile-hero .float-art")
    .evaluate((e) => getComputedStyle(e).animationName);
  await page.locator(".motion-control").click();
  run.pauseMotion = await page.locator("html").getAttribute("data-motion");
  await page.setViewportSize({ width: 720, height: 450 });
  run.zoomEquivalentReflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= innerWidth,
  );
  run.zoomRestriction = await page
    .locator("meta[name=viewport]")
    .getAttribute("content");
  const links = await page
    .locator("a[href]")
    .evaluateAll((es) => [
      ...new Set(
        es
          .map((e) => e.getAttribute("href"))
          .filter((h) => h.startsWith("/") && !h.startsWith("//")),
      ),
    ]);
  run.links = [];
  for (const path of links) {
    const r = await context.request.get(base + path);
    run.links.push({ path, status: r.status() });
  }
  result.runs.push(run);
  await browser.close();
}
await writeFile(
  "docs/audit-evidence/interactions.json",
  JSON.stringify(result, null, 2),
);
console.log(JSON.stringify(result, null, 2));
