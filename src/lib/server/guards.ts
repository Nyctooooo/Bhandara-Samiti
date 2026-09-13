import "server-only";
import { redirect } from "next/navigation";
import { identity } from "./supabase";
export async function requireMember(next = "/contributor") {
  const who = await identity();
  if (!who) redirect(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  return who;
}
export async function requireAdmin() {
  const who = await requireMember("/admin");
  if (!who.access?.adminEligible) redirect("/forbidden");
  if (!who.access.sessionActive)
    redirect("/auth/sign-in?next=/admin&reason=expired");
  if (!who.access.admin) redirect("/auth/mfa");
  return who;
}
