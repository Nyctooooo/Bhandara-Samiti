import { test, expect } from "@playwright/test";
test("security headers and client hydration work together", async ({
  page,
  request,
}) => {
  const response = await page.goto("/");
  const headers = response!.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers["content-security-policy"]).toContain("'nonce-");
  expect(headers["content-security-policy"]).not.toContain("script-src *");
  if (process.env.E2E_PRODUCTION === "1")
    expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
  const control = page.locator(".motion-control");
  await control.click();
  await expect(control).toHaveAttribute("aria-pressed", "true");
  expect(await page.locator("html").getAttribute("data-motion")).toBe("off");
  const privateResponse = await request.get("/api/health");
  expect(privateResponse.headers()["cache-control"]).toContain("no-store");
  expect(await privateResponse.json()).toEqual({ status: "ok" });
  expect((await request.get("/dev/set-admin-password")).status()).toBe(404);
});
