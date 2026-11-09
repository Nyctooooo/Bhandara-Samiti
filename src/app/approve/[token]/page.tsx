import Link from "next/link";
import { origin, publicClient } from "@/lib/server/supabase";
import { readApprovalTarget } from "@/lib/approval";
import { isConfirmToken } from "@/lib/confirm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Approve a contributor",
  robots: { index: false, follow: false },
};

export default async function ApprovePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { token } = await params;
  const { done, error } = await searchParams;
  const result = isConfirmToken(token)
    ? await publicClient().rpc("approval_target", { link_token: token })
    : { data: null, error: null };
  const target = result.error
    ? ({ state: "unknown" } as const)
    : readApprovalTarget(result.data);

  return (
    <div className="section stack confirm-page">
      <span className="eyebrow">BHANDARA SAMITI / CONTRIBUTOR APPROVAL</span>

      {done === "1" && (
        <>
          <h1>APPROVED.</h1>
          <p className="notice info" role="status">
            The applicant is now a verified contributor and can start adding
            bhandaras. They have been notified in their workspace.
          </p>
          <Link className="text-link" href="/samiti-hq/contributors">
            Open the contributor list →
          </Link>
        </>
      )}

      {error === "1" && (
        <>
          <h1>COULD NOT APPROVE.</h1>
          <p className="notice info" role="status">
            The link may have expired, or the application was already handled.
            Open the console to review it there.
          </p>
          <Link className="text-link" href="/samiti-hq/contributors">
            Open the contributor list →
          </Link>
        </>
      )}

      {!done && !error && target.state === "open" && (
        <>
          <h1>APPROVE THIS CONTRIBUTOR?</h1>
          <p>
            <strong>{target.organization}</strong>
            {target.createdAt && (
              <>
                <br />
                <span className="muted">Applied: {target.createdAt}</span>
              </>
            )}
          </p>
          <p className="muted">
            Approving lets them add bhandaras and submit them for review. They
            still cannot publish anything themselves.
          </p>
          <form action="/api/approve" method="post">
            <input type="hidden" name="token" value={token} />
            <div className="row">
              <button className="btn" type="submit">
                Approve contributor
              </button>
              <Link className="btn outline" href="/samiti-hq/contributors">
                Review in console instead
              </Link>
            </div>
          </form>
        </>
      )}

      {!done && !error && target.state !== "open" && (
        <>
          <h1>THIS LINK IS NOT ACTIVE.</h1>
          <p className="notice info" role="status">
            {target.state === "used"
              ? target.decision
                ? `This application was already marked ${target.decision}.`
                : "This application was already handled."
              : target.state === "expired"
                ? "This approval link has expired. Mint a new one from the console."
                : target.state === "closed"
                  ? "This application no longer exists."
                  : "This link is not valid."}
          </p>
          <Link className="text-link" href="/samiti-hq/contributors">
            Open the contributor list →
          </Link>
        </>
      )}

      <p className="muted text-sm">
        <a className="text-link" href={origin()}>
          bhandara-samiti.vercel.app
        </a>
      </p>
    </div>
  );
}
