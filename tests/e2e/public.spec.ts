import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("public navigation, search filters and failure states are real", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "FREE FOOD. GOOD PEOPLE. NEAR YOU." }),
  ).toBeVisible();
  await page.getByLabel("Campus / area", { exact: true }).selectOption("dtu");
  await page.getByLabel("When", { exact: true }).selectOption("today");
  await page.getByRole("button", { name: "Find food →", exact: true }).click();
  await expect(page).toHaveURL(/campus=dtu/);
  await expect(page.getByLabel("When", { exact: true })).toHaveValue("today");
  await expect(
    page.getByRole("heading", { name: "No meals match just yet." }),
  ).toBeVisible();
  await page.goto("/contact");
  await expect(
    page.getByRole("button", { name: "Send message →" }),
  ).toBeDisabled();
  await page.goto("/moderator-apply");
  await expect(page.getByRole("heading", { name: "HELP THE SAMITI." })).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByLabel(/private information responsibly/)).toBeVisible();
});
test("private routes require sign in and mutations deny cross-origin requests", async ({
  page,
  request,
}) => {
  await page.goto("/samiti-hq");
  await expect(page).toHaveURL(/samiti-hq\/login/);
  await expect(
    page.getByRole("heading", { name: "WELCOME TO CONTROL." }),
  ).toBeVisible();
  const response = await request.post("/api/command", {
    headers: { Origin: "https://evil.example" },
    data: { action: "settings", enabled: false, confirmed: true },
  });
  expect(response.status()).toBe(403);
  expect(await response.json()).not.toHaveProperty("stack");
});
test("moderator application is public, labeled and accessible", async ({ page }) => {
  await page.goto("/moderator-apply");
  await expect(page.getByRole("heading", { name: "HELP THE SAMITI." })).toBeVisible();
  await expect(page.getByLabel("Full name *")).toBeVisible();
  await expect(page.getByLabel("Email *")).toHaveAttribute("type", "email");
  await expect(page.getByRole("group", { name: "Before you submit" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit application →" })).toBeDisabled();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
test("moderator application review remains protected", async ({ page }) => {
  await page.goto("/samiti-hq/moderator-applications");
  await expect(page).toHaveURL(/\/samiti-hq\/login/);
});
test("mobile navigation is independent and touch-friendly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "FREE FOOD. NEAR YOU.", exact: true }),
  ).toBeVisible();
  await page.getByText("Menu", { exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Contribute →" })
    .click();
  await expect(page).toHaveURL(/\/join$/);
  await expect(
    page.getByRole("heading", { name: "JOIN THE SAMITI." }),
  ).toBeVisible();
});
test("responsive widths have no horizontal overflow", async ({ page }) => {
  await page.goto("/");
  for (const width of [
    320, 360, 375, 390, 414, 430, 768, 834, 1024, 1280, 1440, 1920,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `width ${width}`,
    ).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: `test-results/home-${test.info().project.name}-desktop.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: `test-results/home-${test.info().project.name}-mobile.png`,
    fullPage: true,
  });
});
test("keyboard, reduced motion and accessibility", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "WHAT’S SERVING?" }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  expect(
    await page
      .locator(".hero .float-art")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
test("public information pages and error page load", async ({ page }) => {
  for (const path of [
    "/regular-places",
    "/map",
    "/alerts",
    "/about",
    "/join",
    "/contact",
    "/report",
    "/privacy",
    "/terms",
    "/guidelines",
  ]) {
    const r = await page.goto(path);
    expect(r?.status(), path).toBe(200);
    await expect(page.locator("main")).toBeVisible();
  }
  const response = await page.goto("/does-not-exist");
  expect(response?.status()).toBe(404);
});
