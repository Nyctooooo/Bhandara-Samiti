import { chromium, webkit } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const results = [];
for (const [name, engine, options] of [
  ["chromium", chromium, {}],
  ["edge", chromium, { channel: "msedge" }],
  ["webkit", webkit, {}],
]) {
  const browser = await engine.launch(options);
  for (const route of [
    "/contributor",
    "/contributor/new",
    "/contributor/profile",
    "/contributor/apply",
    "/contributor/listings/11111111-1111-4111-8111-111111111111",
    "/contributor/listings/11111111-1111-4111-8111-111111111111/review",
    "/samiti-hq",
    "/samiti-hq/bhandaras",
    "/samiti-hq/contributors",
    "/samiti-hq/reports",
    "/samiti-hq/messages",
    "/samiti-hq/audit",
    "/samiti-hq/settings",
    "/auth/mfa",
  ]) {
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let navigationError;
    try {
      await page.goto("https://localhost:3143" + route);
    } catch (e) {
      navigationError = String(e);
    }
    try {
      await page.waitForURL(route.startsWith("/samiti-hq") || route === "/auth/mfa" ? "**/admin/login" : "**/auth/sign-in?**");
      await page.waitForLoadState("networkidle");
      results.push({
        name,
        route,
        finalUrl: page.url(),
        signInVisible: await page
          .getByRole("heading", { name: route.startsWith("/samiti-hq") || route === "/auth/mfa" ? "WELCOME TO CONTROL." : "WELCOME BACK." })
          .isVisible(),
        errors: [...errors],
        navigationError,
      });
    } catch (e) {
      results.push({ name, route, error: String(e), errors: [...errors] });
    }
    await context.close();
  }
  await browser.close();
}
await writeFile(
  "docs/audit-evidence/guards.json",
  JSON.stringify(results, null, 2),
);
console.log(
  JSON.stringify(
    {
      cases: results.length,
      signInVisible: results.filter((r) => r.signInVisible).length,
      errors: results.filter((r) => r.error || r.errors.length),
    },
    null,
    2,
  ),
);
