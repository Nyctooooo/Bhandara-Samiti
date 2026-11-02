import Link from "next/link";
import { origin, publicClient } from "@/lib/server/supabase";
import { isConfirmToken, readConfirmTarget } from "@/lib/confirm";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Confirm a serving",
  robots: { index: false, follow: false },
};

export default async function ConfirmPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { token } = await params;
  const { done, error } = await searchParams;
  const t = translator(await getLocale());

  // A malformed token is treated as "not valid" rather than a 404: this page is
  // reached from a message, so a plain explanation beats an error page.
  const result = isConfirmToken(token)
    ? await publicClient().rpc("confirmation_target", { link_token: token })
    : { data: null, error: null };
  const target = result.error
    ? ({ state: "unknown" } as const)
    : readConfirmTarget(result.data);

  const answered = done === "serving" || done === "not_serving";
  const failed = Boolean(error);

  return (
    <div className="section stack confirm-page">
      <span className="eyebrow">BHANDARA SAMITI / HOST CONFIRMATION</span>

      {failed && (
        <>
          <h1>WE COULD NOT RECORD THAT.</h1>
          <p className="notice info" role="status">
            {error === "1"
              ? "The confirmation could not be saved. The link may have expired, or the serving window may already be over."
              : "Something went wrong saving that."}
          </p>
          <Link className="text-link" href="/">Back to the site →</Link>
        </>
      )}

      {!failed && answered && (
        <>
          <h1>{done === "serving" ? "THANK YOU." : "NOTED. THANK YOU."}</h1>
          <p className="notice info" role="status">
            {done === "serving"
              ? "Your meal is marked as confirmed just now, so people checking the site know it is serving."
              : "Your meal is marked as not serving today, so nobody travels for nothing."}
          </p>
          <Link className="text-link" href="/bhandaras">See the listing →</Link>
        </>
      )}

      {!failed && !answered && target.state === "open" && (
        <>
          <h1>IS THIS MEAL SERVING?</h1>
          <p>
            <strong>{target.title}</strong>
            <br />
            <span className="muted">
              {[target.venue, target.locality].filter(Boolean).join(", ")}
            </span>
          </p>
          {target.confirmedAt && (
            <p className="muted text-sm">
              Last confirmed: {target.confirmedAt}
            </p>
          )}
          <form action="/api/confirm" method="post" className="stack-sm">
            <input type="hidden" name="token" value={token} />
            <p className="muted">
              One tap is enough. This link works once, so only answer for today.
            </p>
            <div className="row">
              <button className="btn" name="response" value="serving" type="submit">
                Yes, we are serving
              </button>
              <button
                className="btn outline"
                name="response"
                value="not_serving"
                type="submit"
              >
                Not serving today
              </button>
            </div>
          </form>
        </>
      )}

      {!failed && !answered && target.state !== "open" && (
        <>
          <h1>THIS LINK IS NOT ACTIVE.</h1>
          <p className="notice info" role="status">
            {target.state === "used"
              ? "This confirmation was already recorded."
              : target.state === "expired"
                ? "This confirmation link has expired. Ask the Samiti for a new one."
                : target.state === "closed"
                  ? "This listing is no longer public."
                  : "This link is not valid. If someone sent it to you, ask them for a new one."}
          </p>
          <Link className="text-link" href="/">Back to the site →</Link>
        </>
      )}

      <p className="muted text-sm">
        {t("Addresses and serving times are listed information, not on-site verification. Confirm details before travelling.")}
        <br />
        <a className="text-link" href={origin()}>bhandara-samiti.vercel.app</a>
      </p>
    </div>
  );
}
