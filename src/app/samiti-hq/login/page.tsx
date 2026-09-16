import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { identity } from "@/lib/server/supabase";
import { AdminAuthFrame } from "@/components/admin/auth-frame";
import { AdminLoginForm } from "@/components/admin/login";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const who = await identity();
  if (who?.access?.role === "moderator") redirect("/moderation/login");
  if (who?.access?.admin) redirect("/samiti-hq");
  if (who?.access?.adminPassword && who.access.sessionActive)
    redirect("/samiti-hq/mfa");
  const { reason } = await searchParams;
  const notice =
    reason === "expired"
      ? "Your admin session expired. Sign in again."
      : reason === "password"
        ? "Enter your admin password to continue."
        : reason === "restricted"
          ? "An authorized admin account is required."
          : "";
  return (
    <AdminAuthFrame
      step="01 / IDENTITY CHECK"
      title="WELCOME TO CONTROL."
      copy="Sign in with your admin credentials. Your authenticator comes next."
    >
      {notice && (
        <p className="notice info" role="status">
          {notice}
        </p>
      )}
      <AdminLoginForm nonce={(await headers()).get("x-nonce") || ""} />
    </AdminAuthFrame>
  );
}
