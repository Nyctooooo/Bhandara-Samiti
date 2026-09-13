import { headers } from "next/headers";
import { PageTitle, Unavailable } from "@/components/shell";
import { ApiForm } from "@/components/forms";
import { reportReasons, uuid } from "@/lib/domain";
import { publicClient } from "@/lib/server/supabase";
import Link from "next/link";
export const metadata = { title: "Report a listing", robots: { index: false } };
export default async function Report({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  const id = (await searchParams).listing;
  if (!uuid.safeParse(id).success)
    return (
      <div className="section stack">
        <h1>WHICH TABLE?</h1>
        <p>Open a listing and choose “Report incorrect information”.</p>
        <Link href="/bhandaras" className="btn">
          Find the listing →
        </Link>
      </div>
    );
  const nonce = (await headers()).get("x-nonce") || "";
  const { data, error } = await publicClient()
    .from("public_bhandaras")
    .select("id,title")
    .eq("id", id!)
    .maybeSingle();
  if (error || !data)
    return (
      <div className="section">
        <Unavailable />
      </div>
    );
  return (
    <div className="section auth stack">
      <PageTitle eyebrow="HELP KEEP THE MAP RIGHT" title="SOMETHING CHANGED?">
        <p>Report: {data.title}</p>
      </PageTitle>
      <div className="form-panel">
        <ApiForm
          url="/api/public/report"
          publicKind="report"
          nonce={nonce}
          label="Submit report →"
          success="Report received. The Samiti will review this listing."
          fields={[
            {
              name: "bhandara_id",
              label: "Listing reference",
              type: "hidden",
              value: id,
            },
            {
              name: "reporter_name",
              label: "Your name",
              minLength: 2,
              maxLength: 100,
            },
            {
              name: "reporter_email",
              label: "Email",
              type: "email",
              maxLength: 254,
            },
            {
              name: "reason",
              label: "Reason",
              options: reportReasons.map((s) => [s, s]),
              wide: true,
            },
            {
              name: "details",
              label: "What should we know?",
              type: "textarea",
              minLength: 10,
              maxLength: 2000,
              wide: true,
            },
          ]}
        />
      </div>
    </div>
  );
}
