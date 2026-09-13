import { headers } from "next/headers";
import { SignInForm } from "@/components/auth";
import { PageTitle } from "@/components/shell";
import { safeReturn } from "@/lib/domain";
export const metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};
export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const nonce = (await headers()).get("x-nonce") || "";
  const params = await searchParams;
  return (
    <div className="section auth stack">
      <PageTitle eyebrow="YOUR SAMITI ACCOUNT" title="WELCOME BACK.">
        <p>
          Sign in for alerts or your contributor workspace. Finding food stays
          free and needs no account.
        </p>
      </PageTitle>
      <div className="form-panel">
        {params.reason === "expired" && (
          <p className="notice info">
            Your admin session has expired. Sign in again to start a fresh
            session.
          </p>
        )}
        <SignInForm nonce={nonce} next={safeReturn(params.next)} />
      </div>
    </div>
  );
}
