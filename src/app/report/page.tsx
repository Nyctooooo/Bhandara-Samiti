import { headers } from "next/headers";
import { PageTitle, Unavailable } from "@/components/shell";
import { ApiForm } from "@/components/forms";
import { reportReasons, uuid } from "@/lib/domain";
import { publicClient } from "@/lib/server/supabase";
import Link from "next/link";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export async function generateMetadata() {
  const t = translator(await getLocale());
  return { title: t("Report a listing"), robots: { index: false } };
}
export default async function Report({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  const id = (await searchParams).listing;
  const t = translator(await getLocale());
  if (!uuid.safeParse(id).success)
    return (
      <div className="section stack">
        <h1>{t("WHICH TABLE?")}</h1>
        <p>{t("Open a listing and choose “Report incorrect information”.")}</p>
        <Link href="/bhandaras" className="btn">
          {t("Find the listing →")}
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
      <PageTitle
        eyebrow={t("HELP KEEP THE MAP RIGHT")}
        title={t("SOMETHING CHANGED?")}
      >
        <p>
          {t("Report")}: {data.title}
        </p>
      </PageTitle>
      <div className="form-panel">
        <ApiForm
          url="/api/public/report"
          publicKind="report"
          nonce={nonce}
          label={t("Submit report →")}
          success={t("Report received. The Samiti will review this listing.")}
          fields={[
            {
              name: "bhandara_id",
              label: t("Listing reference"),
              type: "hidden",
              value: id,
            },
            {
              name: "reporter_name",
              label: t("Your name"),
              maxLength: 100,
            },
            {
              name: "reporter_email",
              label: t("Email"),
              type: "email",
              maxLength: 254,
            },
            {
              name: "reason",
              label: t("Reason"),
              options: reportReasons.map((s) => [s, t(s)]),
              wide: true,
            },
            {
              name: "details",
              label: t("What should we know?"),
              type: "textarea",
              maxLength: 2000,
              wide: true,
            },
          ]}
        />
      </div>
    </div>
  );
}
