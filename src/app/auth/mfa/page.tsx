import { redirect } from "next/navigation";
import { identity } from "@/lib/server/supabase";
import { MFAForm } from "@/components/auth";
import { PageTitle } from "@/components/shell";
export const metadata = {
  title: "Admin verification",
  robots: { index: false, follow: false },
};
export default async function MFA() {
  const who = await identity();
  if (!who) redirect("/auth/sign-in?next=/auth/mfa");
  if (!who.access?.adminEligible) redirect("/contributor");
  if (!who.access.sessionActive)
    redirect("/auth/sign-in?next=/admin&reason=expired");
  if (who.access.admin) redirect("/admin");
  return (
    <div className="section auth stack">
      <PageTitle eyebrow="PRIVATE ADMIN / SECOND STEP" title="VERIFY IT’S YOU.">
        <p>Your authenticator code is required for every admin session.</p>
      </PageTitle>
      <div className="form-panel">
        <MFAForm />
      </div>
    </div>
  );
}
