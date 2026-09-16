import { expect, test } from "@playwright/test";

test("moderation routes keep anonymous users outside the moderation UI", async ({
  page,
}) => {
  for (const path of [
    "/moderation",
    "/moderation/bhandaras",
    "/moderation/bhandaras/00000000-0000-0000-0000-000000000000",
    "/moderation/mfa",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/moderation\/login$/);
  }
});

test("moderator login page is the moderation entry point", async ({ page }) => {
  await page.goto("/moderation/login");
  await expect(
    page.getByRole("heading", { name: "MODERATOR SIGN IN." }),
  ).toBeVisible();
});