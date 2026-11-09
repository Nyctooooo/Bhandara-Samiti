import { PageTitle } from "@/components/shell";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";

export async function generateMetadata() {
  const t = translator(await getLocale());
  return { title: t("Terms of use") };
}

export default async function Terms() {
  const t = translator(await getLocale());
  return (
    <div className="section stack">
      <PageTitle
        eyebrow={t("USING BHANDARA SAMITI")}
        title={t("A SHARED UNDERSTANDING.")}
      />
      <div className="prose">
        <p>
          {t("The operator must review and finalize these terms, its legal identity and applicable jurisdiction before public launch.")}
        </p>
        <h2>{t("Community information")}</h2>
        <p>
          {t("Bhandara Samiti helps people discover free and low-cost meals. Schedules and availability can change. Review the latest information before travelling; hosts manage food preparation, access and serving at their own venues.")}
        </p>
        <h2>{t("Responsible participation")}</h2>
        <p>
          {t("Provide accurate information, respect others’ privacy and upload only media you have permission to use. Do not impersonate organizers, submit misleading reports or try to gain unauthorized access.")}
        </p>
        <h2>{t("Contributor review")}</h2>
        <p>
          {t("Contributor verification grants permission to submit listings for review. It does not grant publishing or admin access. The team may request changes, reject misleading information or suspend accounts that breach community guidelines.")}
        </p>
        <h2>{t("Optional creator support")}</h2>
        <p>
          {t("Creator support is voluntary and separate from food access. Any payment takes place with the external payment provider under its own terms. Finding food here stays free.")}
        </p>
        <h2>{t("Questions")}</h2>
        <p>
          {t("Use the contact page for questions about the platform and the report link on a listing for inaccurate meal information.")}
        </p>
      </div>
    </div>
  );
}
