import { redirect } from "next/navigation";
import { requireAdminPassword } from "@/lib/server/guards";
import { MFAForm, Logout } from "@/components/auth";
import { AdminAuthFrame } from "@/components/admin/auth-frame";
export default async function MFA() {
  const who = await requireAdminPassword();
  if (who.access?.role === "moderator") redirect("/moderation/mfa");
  if (who.access?.admin) redirect("/samiti-hq");
  return (
    <AdminAuthFrame
      step="02 / AUTHENTICATOR CHECK"
      title="ONE LAST CHECK."
      copy="Use the six-digit code from your authenticator. First visit? Open setup to add your private key to Google Authenticator, Microsoft Authenticator, 2FAS or another TOTP app."
    >
      <MFAForm destination="/samiti-hq" />
      <Logout admin />
    </AdminAuthFrame>
  );
}
