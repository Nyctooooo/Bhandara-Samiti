import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const fieldOrder = [
  "full_name", "email", "city_area", "languages", "about", "motivation",
  "management_help", "experience", "weekly_availability", "additional_info",
  "acknowledged_private_information", "acknowledged_confidentiality", "acknowledged_revocation",
];

test("moderator application stays one unified form at all requested widths", async ({ page }) => {
  await page.goto("/moderator-apply");
  const form = page.locator("form.moderator-application-layout");
  await expect(form).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("form")).toHaveCount(1);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(form.locator("header input, header select, header textarea, header button")).toHaveCount(0);
  expect(await page.locator("[id]").evaluateAll((nodes) => {
    const ids = nodes.map((node) => node.id);
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  })).toEqual([]);

  for (const width of [1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const geometry = await form.evaluate((node) => {
      const rect = (selector: string) => {
        const element = node.querySelector(selector)!;
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height, columns: getComputedStyle(element).gridTemplateColumns.split(" ").length };
      };
      const body = rect(".application-form-body");
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        header: rect("header"), intro: rect(".application-intro"), head: rect(".application-form-head"), body,
        responsibility: rect(".application-responsibility"), acknowledgement: rect("fieldset"), submit: rect(".application-form-submit"),
        outside: [...node.querySelectorAll("input:not([type=hidden]):not([name=website]),textarea,select")].some((e) => {
          const r = e.getBoundingClientRect(); return r.x < body.x + 10 || r.right > body.x + body.width - 10;
        }),
        textareaHeights: [...node.querySelectorAll("textarea")].map((e) => e.getBoundingClientRect().height),
      };
    });
    expect(geometry.overflow, `overflow at ${width}`).toBe(false);
    expect(geometry.outside, `controls outside the cream body at ${width}`).toBe(false);
    expect(geometry.header.width).toBeCloseTo(geometry.body.width, 0);
    expect(geometry.body.y).toBeCloseTo(geometry.header.y + geometry.header.height, 0);
    expect(geometry.responsibility.columns).toBe(1);
    expect(geometry.acknowledgement.x).toBeCloseTo(geometry.responsibility.x, 0);
    expect(geometry.submit.x).toBeCloseTo(geometry.responsibility.x, 0);
    expect(geometry.textareaHeights.every((height) => height >= 70 && height <= 120)).toBe(true);
    if (width === 390) {
      expect(geometry.header.columns).toBe(1);
      expect(geometry.head.y).toBeCloseTo(geometry.intro.y + geometry.intro.height, 0);
    } else {
      expect(geometry.header.columns).toBe(2);
      expect(geometry.intro.height).toBeCloseTo(geometry.head.height, 0);
    }
  }
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
});

test("moderator application preserves field order, labels, focus and required acknowledgements", async ({ page }) => {
  await page.goto("/moderator-apply");
  const form = page.locator("form.moderator-application-layout");
  await expect(form).toBeVisible();
  const fields = form.locator("input:not([type=hidden]):not([name=website]),textarea,select");
  expect(await fields.evaluateAll((nodes) => nodes.map((node) => (node as HTMLInputElement).name))).toEqual(fieldOrder);
  for (const name of fieldOrder) {
    const field = form.locator(`[name="${name}"]`);
    await expect(field).toHaveCount(1);
    expect(await field.evaluate((node) => (node as HTMLInputElement).labels?.length)).toBe(1);
    expect(await field.evaluate((node) => (node as HTMLInputElement).required)).toBe(!["experience", "additional_info"].includes(name));
  }
  await fields.first().focus();
  for (const name of fieldOrder) {
    await expect(form.locator(`[name="${name}"]`)).toBeFocused();
    expect(await form.locator(`[name="${name}"]`).evaluate((node) => getComputedStyle(node).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Tab");
  }
  for (const name of fieldOrder.slice(0, 10).filter((name) => name !== "weekly_availability")) {
    await form.locator(`[name="${name}"]`).fill(name === "email" ? "ui-check@example.invalid" : "Local UI validation without sending an application.");
  }
  const valid = () => form.evaluate((node) => (node as HTMLFormElement).checkValidity());
  expect(await valid()).toBe(false);
  for (const name of fieldOrder.slice(10)) {
    // Click the text label, verifying its association as well as native validation.
    await form.locator(`label:has([name="${name}"])`).click();
    await expect(form.locator(`[name="${name}"]`)).toBeChecked();
  }
  expect(await valid()).toBe(true);
  for (const name of fieldOrder.slice(10)) {
    await form.locator(`[name="${name}"]`).uncheck();
    expect(await valid()).toBe(false);
    await form.locator(`[name="${name}"]`).check();
  }
});

async function verifiedForm(page: import("@playwright/test").Page) {
  await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js*", (route) => route.fulfill({ contentType: "application/javascript", body: `window.turnstile={render(node,opts){const input=document.createElement('input');input.type='hidden';input.name='cf-turnstile-response';input.value='test-widget-token';node.append(input);setTimeout(()=>opts.callback('test-widget-token'),0);return 'test-widget'},remove(){}};` }));
  await page.goto("/moderator-apply");
  for (const name of ["full_name","city_area","languages","about","motivation","management_help"]) await page.locator(`[name="${name}"]`).fill("Test volunteer with relevant community experience.");
  await page.locator('[name="email"]').fill("ui-check@example.invalid");
  for (const name of fieldOrder.slice(10)) await page.locator(`[name="${name}"]`).check();
  return page.getByRole("button", { name: "Submit application →" });
}

test("verified application sends only schema fields and resets successfully", async ({ page }) => {
  const { moderatorApplicationSchema } = await import("../../src/lib/domain");
  let requests = 0;
  await page.route("**/api/public/moderator-application", async (route) => {
    const body = route.request().postDataJSON();
    expect(moderatorApplicationSchema.safeParse(body.payload).success).toBe(true);
    expect(body.payload).not.toHaveProperty("cf-turnstile-response");
    expect(body.payload).not.toHaveProperty("website");
    expect(body).toMatchObject({ token: "test-widget-token", website: "" });
    requests++; await route.fulfill({ json: { ok: true } });
  });
  await (await verifiedForm(page)).click();
  await expect(page.getByRole("status").filter({ hasText: "Thanks for applying" })).toBeVisible();
  await expect(page.locator('[name="full_name"]')).toHaveValue("");
  expect(requests).toBe(1);
});

test("application field errors focus the control and preserve entered answers", async ({ page }) => {
  const button = await verifiedForm(page);
  await page.locator('[name="email"]').fill("bad-address");
  await button.click();
  await expect(page.locator('[name="email"]')).toBeFocused();
  await expect(page.locator("#email-error")).toBeVisible();
  await expect(page.locator('[name="full_name"]')).not.toHaveValue("");
  await page.locator('[name="email"]').fill("ui-check@example.invalid");
  await page.locator('[name="acknowledged_confidentiality"]').uncheck();
  await button.click();
  await expect(page.locator('[name="acknowledged_confidentiality"]')).toBeFocused();
  await expect(page.locator("#acknowledged_confidentiality-error")).toBeVisible();
  await page.locator('[name="acknowledged_confidentiality"]').check();
  await page.route("**/api/public/moderator-application", (route) => route.fulfill({ status: 422, json: { error: "Please check the highlighted fields.", fields: { "payload.city_area": "Please provide your city." } } }));
  await button.click();
  await expect(page.locator('[name="city_area"]')).toBeFocused();
  await expect(page.locator("#city_area-error")).toHaveText("Please provide your city.");
});
