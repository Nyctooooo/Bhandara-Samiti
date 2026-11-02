import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("address-first public navigation, search and filters work", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /FREE & LOW-COST.*IN DELHI/s })).toBeVisible();
  await expect(page).toHaveTitle(/Free & low-cost community meals/);
  await expect(page.getByLabel("Area / neighbourhood")).toHaveValue("");
  await page.getByLabel("Area / neighbourhood").selectOption({ index: 1 });
  await page.getByLabel("When").selectOption("today");
  await page.getByRole("button", { name: "Find food →" }).click();
  await expect(page).toHaveURL(/area=/);
  await expect(page.getByLabel("When")).toHaveValue("today");
  await page.goto("/bhandaras");
  await expect(page.getByLabel("Area / neighbourhood")).toHaveValue("");
  await page.getByLabel("Search", { exact: true }).fill("Bangla Sahib");
  await page.getByRole("button", { name: "Find food →" }).click();
  await expect(page).toHaveURL(/q=Bangla/);
  await expect(page.locator("#meal-results article.card")).toHaveCount(1);
  await page.goto("/map");
  await expect(page.getByRole("heading", { name: "FIND THE ADDRESS." })).toBeVisible();
  await expect(page.locator("#meal-results article.card")).toHaveCount(6);
  await expect(page.locator(".maplibregl-canvas")).toHaveCount(1);
  await expect(page.locator(".discovery-pin")).toHaveCount(0);
});

test("the list starts at six and loads more on request", async ({ page }) => {
  await page.goto("/bhandaras");
  await expect(page.locator("#meal-results article.card")).toHaveCount(6);
  await expect(page.getByText("Showing 6 of 58 meals.")).toBeVisible();
  await page.getByRole("link", { name: /Load 12 more/ }).click();
  await expect(page).toHaveURL(/show=18/);
  await expect(page.locator("#meal-results article.card")).toHaveCount(18);
  await page.getByRole("link", { name: /Show all 58/ }).click();
  await expect(page.locator("#meal-results article.card")).toHaveCount(58);
  await expect(page.getByText("Showing all 58 meals.")).toBeVisible();
});

test("public details never present stored coordinates as verified pins", async ({ page }) => {
  await page.goto("/bhandaras/meal-ae7f9606-7923-42a8-8687-5c74d0f54052");
  const search = page.getByRole("link", { name: /Search address on Google Maps/ });
  await expect(search).toBeVisible();
  await expect(search).toHaveAttribute("href", /maps\/search\/\?api=1&query=/);
  await expect(page.getByRole("link", { name: /directions/i })).toHaveCount(0);
  await page.goto("/bhandaras/meal-96144b68-cd64-46f7-baab-a0090625228d");
  await expect(page.getByRole("link", { name: /Search address on Google Maps/ })).toHaveCount(0);
  await expect(page.getByText(/too broad for a reliable map search/)).toBeVisible();
});

test("the area filter narrows the list to one neighbourhood", async ({ page }) => {
  await page.goto("/bhandaras");
  const select = page.getByLabel("Area / neighbourhood");
  const values = await select
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value).filter(Boolean),
    );
  expect(values.length).toBeGreaterThan(5);
  const area = values[0];
  await select.selectOption(area);
  await page.getByRole("button", { name: "Find food →" }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("area"))
    .toBe(area);
  await expect(page.locator(".finder-top strong")).toHaveText(area);
  await expect(page.getByText(new RegExp(`Every approved meal written in ${area}`))).toBeVisible();
  const cards = await page.locator("#meal-results article.card").count();
  expect(cards).toBeGreaterThan(0);
  expect(cards).toBeLessThanOrEqual(6);
  await expect(page.getByText(/Showing (?:all )?\d+(?: of \d+)? meals?\./)).toBeVisible();
  await page.goto(`/map?area=${encodeURIComponent(area)}`);
  await expect(page.locator("#meal-results article.card")).toHaveCount(cards);
  await expect(page.getByText(new RegExp(`Every approved meal written in ${area}`))).toBeVisible();
});

test("an unmatched search offers a clear way back to all meals", async ({ page }) => {
  await page.goto("/bhandaras?q=zz-no-such-venue-zz");
  await expect(page.getByText("No meals match these filters.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Clear filters →" })).toHaveAttribute("href", "/bhandaras");
});

test("public discovery does not request geolocation", async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { locationRequests?: number }).locationRequests = 0;
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: () => { (window as Window & { locationRequests?: number }).locationRequests!++; },
    } });
  });
  await page.goto("/");
  await page.goto("/bhandaras");
  await page.goto("/map");
  expect(await page.evaluate(() => (window as Window & { locationRequests?: number }).locationRequests)).toBe(0);
  await expect(page.getByRole("button", { name: /Use my location|Refresh my location/ })).toHaveCount(0);
});
test("detail status and unverified schedule copy are honest", async ({ page }) => {
  await page.goto("/bhandaras/meal-ae7f9606-7923-42a8-8687-5c74d0f54052");
  await expect(page.locator(".form-panel .status")).toBeVisible();
  await expect(page.getByRole("heading", { name: "CHECK THE DETAILS." })).toBeVisible();
  await expect(page.getByText("COME WHILE IT'S SERVING")).toHaveCount(0);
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
    page.getByRole("heading", { name: "FREE & LOW-COST MEALS.", exact: true }),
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
