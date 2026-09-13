import { requireMember } from "@/lib/server/guards";
import { ApiForm } from "@/components/forms";
import { PageTitle, Unavailable } from "@/components/shell";
export default async function Profile() {
  const who = await requireMember();
  const { data, error } = await who.db
    .from("profiles")
    .select("display_name")
    .eq("id", who.user.id)
    .maybeSingle();
  if (error) return <Unavailable />;
  return (
    <div className="stack">
      <PageTitle eyebrow="MY PROFILE" title="A NAME BEHIND THE GOOD." />
      <div className="form-panel stack">
        <p>Signed in as {who.user.email}</p>
        <ApiForm
          action="profile"
          fields={[
            {
              name: "display_name",
              label: "Display name",
              maxLength: 100,
              value: data?.display_name || "",
            },
          ]}
          success="Your profile is updated."
        />
      </div>
    </div>
  );
}
