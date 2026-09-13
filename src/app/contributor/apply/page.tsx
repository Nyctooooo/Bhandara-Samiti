import { requireMember } from "@/lib/server/guards";
import { redirect } from "next/navigation";
import { PageTitle, Unavailable } from "@/components/shell";
import { ApiForm } from "@/components/forms";
export default async function Apply() {
  const who = await requireMember("/contributor/apply");
  const { data, error } = await who.db
    .from("contributors")
    .select("id")
    .eq("id", who.user.id)
    .maybeSingle();
  if (error) return <Unavailable />;
  if (data) redirect("/contributor");
  return (
    <div className="stack">
      <PageTitle
        eyebrow="CONTRIBUTOR APPLICATION"
        title="JOIN THE HANDS BEHIND THE MEALS."
      />
      <div className="form-panel">
        <ApiForm
          action="apply"
          nested
          label="Send application →"
          success="Application submitted for review."
          redirectTo="/contributor"
          fields={[
            {
              name: "organization",
              label: "Organization / Samiti",
              minLength: 2,
              maxLength: 160,
            },
            {
              name: "phone",
              label: "Contact phone",
              type: "tel",
              maxLength: 20,
              help: "Private. Used only for contributor verification.",
            },
            {
              name: "motivation",
              label: "Tell us about your community work",
              type: "textarea",
              minLength: 20,
              maxLength: 2000,
              wide: true,
            },
          ]}
        />
      </div>
    </div>
  );
}
