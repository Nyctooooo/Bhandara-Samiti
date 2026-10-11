import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("public navigation, search filters and failure states are real", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "FREE & LOW-COST. NEAR YOU." }),
  ).toBeVisible();
  await expect(page).toHaveTitle(/Free & low-cost community meals/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /free and low-cost/);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /Free & low-cost/);
  await expect(page.getByText("Serving now includes meals scheduled for this IST time.", { exact: false })).toBeVisible();
  await expect(page.getByText("Confirmed now means a recent on-site confirmation", { exact: false })).toBeVisible();
  await expect(page.getByLabel("Campus / area", { exact: true })).toHaveValue("");
  await expect(page.getByText("All Delhi", { exact: true })).toBeVisible();
  await page.getByLabel("Campus / area", { exact: true }).selectOption("dtu");
  await page.getByLabel("When", { exact: true }).selectOption("today");
  await page.getByRole("button", { name: "Find food →", exact: true }).click();
  await expect(page).toHaveURL(/campus=dtu/);
  await expect(page.getByLabel("When", { exact: true })).toHaveValue("today", { timeout: 20000 });
  await page.goto("/bhandaras");
  await expect(page.getByLabel("Campus / area", { exact: true })).toHaveValue("");
  await expect(page.getByText("All Delhi", { exact: true })).toBeVisible();
  await page.goto("/contact");
  await expect(
    page.getByRole("button", { name: "Send message →" }),
  ).toBeDisabled();
  await page.goto("/moderator-apply");
  await expect(page.getByRole("heading", { name: "HELP THE SAMITI." })).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByLabel(/private information responsibly/)).toBeVisible();
});
test("location permission sorts without putting coordinates in the URL", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 28.61, longitude: 77.20 });
  await page.goto("/bhandaras");
  await expect(page.getByRole("button", { name: "Refresh my location" })).toBeVisible({ timeout: 15000 });
  await expect(page).not.toHaveURL(/(?:lat|lng|radius)=/);
  await expect(page.getByLabel("Campus / area", { exact: true })).toHaveValue("");
  await page.goto("/map");
  await expect(page).not.toHaveURL(/(?:lat|lng|radius)=/);
  await expect(page.getByRole("button", { name: "Refresh my location" })).toBeVisible();
  await expect(page.getByRole("region", { name: /Map of \d+ meal locations/ })).toBeVisible();
  await expect(page.locator(".discovery-pin").first()).toBeVisible();
  await expect(page.locator(".visitor-pin")).toBeVisible();
});
for (const [campus, name] of [["dtu", "DTU"], ["nsut-main", "NSUT Main"], ["igdtuw", "IGDTUW"]] as const) {
  test(`${name} selection keeps the list and map in campus mode`, async ({ page }) => {
    await page.goto(`/bhandaras?campus=${campus}`);
    await expect(page.getByLabel("Campus / area", { exact: true })).toHaveValue(campus);
    await expect(page.locator(".finder-top strong")).toHaveText(`Nearest to ${name}`);
    await expect(page.locator(".finder-top .location-action")).toHaveCount(0);
    await page.goto(`/map?campus=${campus}`);
    await expect(page.getByLabel("Campus / area", { exact: true })).toHaveValue(campus);
    await expect(page.getByText(`Nearest to ${name}`, { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "List view →" })).toHaveAttribute("href", `/bhandaras?campus=${campus}`);
  });
}
test("All Delhi keeps the optional private location control", async ({ page }) => {
  await page.goto("/bhandaras");
  await expect(page.locator(".finder-top strong")).toHaveText("All Delhi");
  await expect(page.locator(".finder-top").getByRole("button", { name: "Use my location" })).toBeVisible();
});
test("mobile hero location success reveals focused results without publishing coordinates", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: (success: PositionCallback) =>
        success({ coords: { latitude: 28.61, longitude: 77.20 } } as GeolocationPosition),
    } });
  });
  await page.goto("/");
  await expect(page.locator(".mobile-hero").getByRole("button", { name: "Use my location" })).toBeVisible();
  await page.locator(".mobile-hero").getByRole("button", { name: "Use my location" }).click();
  await expect(page.locator("#meal-results")).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(page.locator(".mobile-hero .location-message")).toContainText("Showing nearest meals first");
  await expect(page).not.toHaveURL(/(?:lat|lng|radius)=/);
});

test("mobile hero location denial and failure leave the page in place", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) =>
        error({ code: 1 } as GeolocationPositionError),
    } });
  });
  await page.goto("/");
  await page.locator(".mobile-hero").getByRole("button", { name: "Use my location" }).click();
  await expect(page.locator(".mobile-hero .location-message")).toContainText("All Delhi meals are still shown");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator("#meal-results")).not.toBeFocused();
  await expect(page).not.toHaveURL(/(?:lat|lng|radius)=/);
});

test("mobile hero does not scroll when geolocation is unavailable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: undefined });
  });
  await page.goto("/");
  await page.locator(".mobile-hero").getByRole("button", { name: "Use my location" }).click();
  await expect(page.locator(".mobile-hero .location-message")).toContainText("Location is unavailable");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator("#meal-results")).not.toBeFocused();
});
test("map discovery explains prices and serving status accessibly", async ({ page }) => {
  await page.goto("/map");
  await expect(page.getByText("approved free and low-cost meal locations", { exact: false })).toBeVisible();
  await expect(page.getByLabel("When", { exact: true })).toHaveAttribute("aria-describedby", "serving-now-explanation");
  await expect(page.locator("#serving-now-explanation")).toContainText("Scheduled now is not live verification");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
});
test("denied location leaves All Delhi discovery usable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { value: {
      getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) =>
        error({ code: 1 } as GeolocationPositionError),
    } });
  });
  await page.goto("/bhandaras");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByRole("status")).toContainText("All Delhi meals are still shown");
  await expect(page.getByText("All Delhi", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Campus / area", { exact: true })).toBeVisible();
  await expect(page).not.toHaveURL(/(?:lat|lng|radius)=/);
});
test("shared map pins expose every listing while keeping the visitor separate", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 28.61, longitude: 77.20 });
  await page.goto("/map");
  const pins = page.locator(".discovery-pin");
  await expect(pins.first()).toBeVisible();
  await expect(page.locator(".visitor-pin")).toBeVisible();
  const cards = await page.locator(".card").count();
  await expect.poll(async () => (await pins.allTextContents())
    .reduce((sum, count) => sum + Number(count), 0)).toBe(cards);
  const counts = (await pins.allTextContents()).map(Number);
  const largest = Math.max(...counts);
  await pins.nth(counts.indexOf(largest)).click();
  const panel = page.locator(".map-group-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator("li a")).toHaveCount(largest);
  await expect(panel.locator("li").first()).toContainText("·");
  await expect(page.getByText("Street tiles are not configured")).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
  await page.goto("/map?category=langar");
  await expect(page.locator(".discovery-pin").first()).toBeVisible();
  const filteredCards = await page.locator(".card").count();
  await expect.poll(async () => (await page.locator(".discovery-pin").allTextContents())
    .reduce((sum, count) => sum + Number(count), 0)).toBe(filteredCards);
  expect(filteredCards).toBeLessThan(cards);
});
test("a failed location refresh clears the old position without losing discovery", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await page.addInitScript(() => {
    let calls = 0;
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: (success: PositionCallback, error: PositionErrorCallback) => {
        calls += 1;
        if (calls === 1) success({ coords: { latitude: 28.61, longitude: 77.20 } } as GeolocationPosition);
        else error({ code: 1 } as GeolocationPositionError);
      },
    } });
    Object.defineProperty(window, "__geoCalls", { get: () => calls });
  });
  await page.goto("/bhandaras?category=langar");
  await expect(page.getByRole("button", { name: "Refresh my location" })).toBeVisible();
  await expect(page.locator(".card .muted").first()).toContainText("away");
  await page.getByRole("button", { name: "Refresh my location" }).click();
  await expect(page.getByRole("button", { name: "Use my location" })).toBeVisible();
  await expect(page.locator(".card .muted").first()).not.toContainText("away");
  await expect(page).toHaveURL(/category=langar/);
  await expect(page).not.toHaveURL(/(?:lat|lng|radius)=/);
  expect(await page.evaluate(() => (window as unknown as { __geoCalls: number }).__geoCalls)).toBe(2);
});
test("time-sensitive filters refresh their route without losing filters or location", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await page.addInitScript(() => {
    let calls = 0;
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: (success: PositionCallback) => {
        calls += 1;
        success({ coords: { latitude: 28.61, longitude: 77.20 } } as GeolocationPosition);
      },
    } });
    Object.defineProperty(window, "__geoCalls", { get: () => calls });
  });
  await page.clock.install();
  for (const timing of ["now", "soon"]) {
    await page.goto(`/bhandaras?when=${timing}&category=langar`);
    await expect(page.getByRole("button", { name: "Refresh my location" })).toBeVisible();
    await page.waitForTimeout(700);
    const requests: string[] = [];
    const observe = (request: { url: () => string }) => {
      if (request.url().includes(`when=${timing}`) && request.url().includes("_rsc="))
        requests.push(request.url());
    };
    page.on("request", observe);
    await page.clock.fastForward(61000);
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    await expect(page.getByLabel("When", { exact: true })).toHaveValue(timing);
    await expect(page.locator('select[name="category"]')).toHaveValue("langar");
    await expect(page).toHaveURL(new RegExp(`when=${timing}.*category=langar`));
    await expect(page.getByRole("button", { name: "Refresh my location" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __geoCalls: number }).__geoCalls)).toBe(1);
    await page.waitForTimeout(300);
    expect(requests.length).toBeLessThan(3);
    page.off("request", observe);
  }
});
test("detail availability badge advances with the IST serving window", async ({ page, request }) => {
  const response = await request.get("/api/bhandaras");
  expect(response.ok()).toBe(true);
  const body = await response.json();
  const item = body.items.find((row: {
    recurring: boolean; weekdays: number[]; serving_start_time: string | null;
    serving_end_time: string | null; serving_start_time_2: string | null;
    serving_end_time_2: string | null;
    recurrence_starts_on: string | null; recurrence_ends_on: string | null;
  }) => row.recurring && row.weekdays.length && row.serving_start_time_2 && row.serving_end_time_2 &&
    row.serving_end_time_2 > row.serving_start_time_2 && !row.recurrence_ends_on);
  expect(item).toBeTruthy();
  const day = new Date(Date.parse("2030-09-08T00:00:00Z") + item.weekdays[0] * 86400000)
    .toISOString().slice(0, 10);
  const start = Date.parse(`${day}T${item.serving_start_time_2}+05:30`);
  const end = Date.parse(`${day}T${item.serving_end_time_2}+05:30`);
  await page.clock.install();
  await page.goto(`/bhandaras/${item.slug}`);
  const badge = page.locator(".form-panel .status");
  await expect(badge).toBeVisible();
  await page.waitForTimeout(500);
  await page.clock.setFixedTime(new Date(start + 5 * 60000));
  await page.clock.fastForward(61000);
  await expect(badge).toContainText("Scheduled now");
  await page.clock.setFixedTime(new Date(end + 5 * 60000));
  await page.clock.fastForward(61000);
  await expect(badge).not.toContainText("Scheduled now");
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
