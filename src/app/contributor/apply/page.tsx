import { requireMember } from "@/lib/server/guards";
import { redirect } from "next/navigation";
import { Unavailable } from "@/components/shell";
import { ApplicationFrame } from "@/components/application-frame";
import { ApiForm } from "@/components/forms";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export default async function Apply() {
  const who = await requireMember("/contributor/apply");
  const t = translator(await getLocale());
  const { data, error } = await who.db
    .from("contributors")
    .select("id")
    .eq("id", who.user.id)
    .maybeSingle();
  if (error) return <Unavailable />;
  if (data) redirect("/contributor");
  return (
    <ApplicationFrame>
      <div className="form-panel">
        <ApiForm
          action="apply"
          nested
          label={t("Send application →")}
          success={t("Application submitted for review.")}
          redirectTo="/contributor"
          fields={[
            {
              name: "organization",
              label: t("Organization / Samiti"),
              maxLength: 160,
            },
            {
              name: "phone",
              label: t("Contact phone"),
              type: "tel",
              maxLength: 20,
              help: t("Private. Used only for contributor verification."),
            },
            {
              name: "motivation",
              label: t("Tell us about your community work"),
              type: "textarea",
              maxLength: 2000,
              wide: true,
            },
          ]}
        />
      </div>
    </ApplicationFrame>
  );
}
