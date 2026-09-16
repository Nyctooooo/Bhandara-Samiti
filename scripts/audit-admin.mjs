import { chromium, webkit, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
const evidence = "docs/admin-evidence";
await mkdir(evidence, { recursive: true });
const result = {
  date: new Date().toISOString(),
  scope:
    "Live anonymous routes plus isolated real-component fixtures with synthetic data and mocked UI responses. Not hosted Supabase acceptance.",
  browsers: [],
};
const widths = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920];
for (const [name, engine, options] of [
  ["chromium", chromium, {}],
  ["edge", chromium, { channel: "msedge" }],
  ["webkit", webkit, {}],
]) {
  const browser = await engine.launch(options);
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const report = { name, widths: [], guards: [], accessibility: [], errors };
  result.browsers.push(report);
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const route of [
      "/samiti-hq",
      "/samiti-hq/mfa",
      "/samiti-hq/settings",
      "/samiti-hq/security",
      "/samiti-hq/notifications",
      "/samiti-hq/bhandaras",
      "/samiti-hq/contributors",
      "/samiti-hq/reports",
      "/samiti-hq/messages",
      "/samiti-hq/audit",
      "/auth/mfa",
    ]) {
      await page.goto("http://localhost:3000" + route);
      await expect(page).toHaveURL(/\/admin\/login$/);
      await expect(
        page.getByRole("heading", { name: "WELCOME TO CONTROL." }),
      ).toBeVisible();
      report.guards.push(route);
    }
    for (const target of [
      "http://localhost:3000/admin/login",
      "http://127.0.0.1:3102/admin",
      "http://127.0.0.1:3102/admin/bhandaras",
      "http://127.0.0.1:3102/admin?empty",
    ]) {
      await page.goto(target);
      await page.locator(".admin-root h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        report.widths.push({ target, width, overflow });
        expect(overflow, `${name} ${target} at ${width}`).toBe(false);
      }
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        report.accessibility.push({
          target,
          width,
          violations: axe.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.map((n) => ({
              target: n.target,
              summary: n.failureSummary,
            })),
          })),
        });
        if (name === "chromium") {
          const label = target.includes("login")
            ? "login"
            : target.includes("empty")
              ? "empty"
              : target.includes("bhandaras")
                ? "review"
                : "dashboard";
          await page.screenshot({
            path: `${evidence}/${label}-${width}.png`,
            fullPage: true,
          });
        }
      }
    }
    await page.goto("http://127.0.0.1:3102/admin");
    await page.setViewportSize({ width: 390, height: 844 });
    const trigger = page.getByRole("button", { name: "Open admin navigation" });
    await trigger.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: /Contributors/ })
      .click();
    await expect(page).toHaveURL(/\/admin\/contributors$/);
    await expect(page.getByRole("dialog")).not.toBeVisible();
    report.drawer = "Escape, focus restoration and navigation passed";
    await page.route("**/api/samiti-hq/auth", async (route) => {
      const data = route.request().postDataJSON();
      if (data.action === "login")
        return route.fulfill({
          json:
            data.password === "valid-fixture-password"
              ? { ok: true }
              : { error: "Sign-in failed. Check your email and password." },
          status: data.password === "valid-fixture-password" ? 200 : 401,
        });
      if (data.action === "mfa-enroll")
        return route.fulfill({
          json: {
            ok: true,
            factorId: "44444444-4444-4444-8444-444444444444",
            secret: "SYNTHETICSETUPKEY",
          },
        });
      if (data.action === "mfa-verify")
        return route.fulfill({
          json:
            data.code === "123456"
              ? { ok: true }
              : { error: "That authenticator code is invalid or expired." },
          status: data.code === "123456" ? 200 : 422,
        });
      return route.fulfill({ json: { ok: true } });
    });
    await page.goto("http://127.0.0.1:3102/admin/login");
    await page
      .getByLabel("Email address", { exact: true })
      .fill("admin@example.test");
    await page
      .getByLabel("Password", { exact: true })
      .fill("wrong-fixture-password");
    await page.getByRole("button", { name: "Enter command center ↗" }).click();
    await expect(page.getByRole("alert")).toContainText("Sign-in failed");
    await page
      .getByLabel("Password", { exact: true })
      .fill("valid-fixture-password");
    await page.getByRole("button", { name: "Enter command center ↗" }).click();
    await expect(page).toHaveURL(/\/admin\/mfa$/);
    await page
      .getByRole("button", { name: "Set up / open authenticator →" })
      .click();
    await expect(page.locator("code")).toHaveText("SYNTHETICSETUPKEY");
    await page.getByLabel("Authenticator code").fill("000000");
    await page.getByRole("button", { name: "Verify & enter admin →" }).click();
    await expect(page.getByRole("alert")).toContainText("invalid or expired");
    await page.getByLabel("Authenticator code").fill("123456");
    await page.getByRole("button", { name: "Verify & enter admin →" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    report.authUI =
      "Wrong password, valid password, enrollment key, wrong TOTP and valid TOTP UI transitions passed using mocked responses";
    await page.goto("http://localhost:3000/contributor");
    await expect(page).toHaveURL(/\/auth\/sign-in/);
    await expect(
      page.getByRole("heading", { name: "WELCOME BACK." }),
    ).toBeVisible();
    report.contributor = "Anonymous contributor still routes to email OTP";
  } catch (e) {
    report.failure = String(e);
  }
  await browser.close();
  await writeFile(`${evidence}/results.json`, JSON.stringify(result, null, 2));
}
console.log(
  JSON.stringify(
    result.browsers.map((b) => ({
      name: b.name,
      guards: b.guards.length,
      widths: b.widths.length,
      axeViolations: b.accessibility.flatMap((a) => a.violations).length,
      errors: b.errors,
      drawer: b.drawer,
      authUI: b.authUI,
      failure: b.failure,
    })),
    null,
    2,
  ),
);
if (
  result.browsers.some(
    (b) =>
      b.failure ||
      b.errors.length ||
      b.accessibility.some((a) => a.violations.length),
  )
)
  process.exitCode = 1;
