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
  if (!who.access?.admin) redirect("/admin/mfa");
  return who;
}
export async function requireAdminPassword() {
  const who = await identity();
  if (!who) redirect("/admin/login");
  if (!who.access?.adminEligible) redirect("/admin/login?reason=restricted");
  if (!who.access.sessionActive) redirect("/admin/login?reason=expired");
  if (!who.access.adminPassword) redirect("/admin/login?reason=password");
  return who;
}
