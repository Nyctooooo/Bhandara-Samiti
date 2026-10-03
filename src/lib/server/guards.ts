import "server-only";
import { redirect } from "next/navigation";
import { identity } from "./supabase";
export async function requireMember(next = "/contributor") {
  const who = await identity();
  if (!who) redirect(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  return who;
}
export async function requireAdmin() {
  const who = await requireAdminPassword();
  if (who.access?.role !== "owner") redirect("/moderation");
  if (!who.access?.admin) redirect("/samiti-hq/mfa");
  const activity = await who.db.rpc("touch_owner_workspace_activity");
  if (activity.error || activity.data !== true) redirect("/samiti-hq/mfa");
  return who;
}
export async function requireModerator() {
  const who = await identity();
  if (!who?.access?.adminEligible || !who.access.adminPassword || !who.access.sessionActive)
    redirect("/moderation/login");
  if (!who.access.moderator) redirect("/moderation/mfa");
  return who;
}
export async function requireAdminPassword() {
  const who = await identity();
  if (!who) redirect("/samiti-hq/login");
  if (!who.access?.adminEligible) redirect("/samiti-hq/login?reason=restricted");
  if (!who.access.sessionActive) redirect("/samiti-hq/login?reason=expired");
  if (!who.access.adminPassword) redirect("/samiti-hq/login?reason=password");
  return who;
}
