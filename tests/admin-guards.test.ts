import { beforeEach, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ identity: vi.fn(), rpc: vi.fn() }));
vi.mock("../src/lib/server/supabase", () => ({ identity: m.identity }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("redirect:" + url);
  },
}));
import {
  requireModerator,
  requireAdmin,
  requireAdminPassword,
  requireMember,
} from "../src/lib/server/guards";
const access = {
  adminEligible: true,
  adminPassword: true,
  sessionActive: true,
  admin: true,
  role: "owner",
  moderator: true,
};
beforeEach(() => {
  vi.resetAllMocks();
  m.rpc.mockResolvedValue({ data: true, error: null });
});
it("anonymous admin routes use the separate login while contributors retain OTP", async () => {
  m.identity.mockResolvedValue(null);
  await expect(requireAdmin()).rejects.toThrow("redirect:/samiti-hq/login");
  await expect(requireMember()).rejects.toThrow(
    "redirect:/auth/sign-in?next=%2Fcontributor",
  );
});
it.each([
  ["adminEligible", "restricted"],
  ["sessionActive", "expired"],
  ["adminPassword", "password"],
])("denies missing %s before rendering protected UI", async (key, reason) => {
  m.identity.mockResolvedValue({ access: { ...access, [key]: false } });
  await expect(requireAdmin()).rejects.toThrow(
    "redirect:/samiti-hq/login?reason=" + reason,
  );
});
it("password-only admins can set up MFA but cannot enter the console", async () => {
  const who = { access: { ...access, admin: false } };
  m.identity.mockResolvedValue(who);
  expect(await requireAdminPassword()).toBe(who);
  await expect(requireAdmin()).rejects.toThrow("redirect:/samiti-hq/mfa");
});
it("admits a current password and TOTP verified admin", async () => {
  const who = { access, db: { rpc: m.rpc } };
  m.identity.mockResolvedValue(who);
  expect(await requireAdmin()).toBe(who);
  expect(m.rpc).toHaveBeenCalledWith("touch_owner_workspace_activity");
});

it("requires MFA when the server-side owner activity check expires", async () => {
  m.identity.mockResolvedValue({ access: { ...access, admin: false } });
  await expect(requireAdmin()).rejects.toThrow("redirect:/samiti-hq/mfa");
  m.identity.mockResolvedValue({ access, db: { rpc: m.rpc } });
  m.rpc.mockResolvedValue({ data: false, error: null });
  await expect(requireAdmin()).rejects.toThrow("redirect:/samiti-hq/mfa");
});

it("keeps moderator accounts outside the owner console", async () => {
  m.identity.mockResolvedValue({ access: { ...access, role: "moderator", admin: false, moderator: true } });
  await expect(requireAdmin()).rejects.toThrow("redirect:/moderation");
  expect(await requireModerator()).toBeTruthy();
  expect(m.rpc).not.toHaveBeenCalled();
});
it("requires eligible password and live MFA sessions for moderation", async () => {
  for (const patch of [{adminEligible:false},{adminPassword:false},{sessionActive:false}]) {
    m.identity.mockResolvedValue({access:{...access,...patch}});
    await expect(requireModerator()).rejects.toThrow("redirect:/moderation/login");
  }
  m.identity.mockResolvedValue({access:{...access,moderator:false}});
  await expect(requireModerator()).rejects.toThrow("redirect:/moderation/mfa");
});
