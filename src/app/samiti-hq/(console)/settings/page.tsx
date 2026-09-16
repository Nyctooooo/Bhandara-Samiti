import { requireAdmin } from "@/lib/server/guards";
import { ApiForm } from "@/components/forms";
import { PageTitle, Unavailable } from "@/components/shell";
export default async function Settings() {
  const who = await requireAdmin();
  const { data, error } = await who.db
    .from("site_settings")
    .select("submissions_open")
    .single();
  return (
    <div className="stack">
      <PageTitle
        eyebrow="ADMIN / PLATFORM SETTINGS"
        title="LOOK AFTER THE TABLE."
      />
      {error ? (
        <Unavailable />
      ) : (
        <div className="form-panel stack">
          <h3>
            Contributor submissions are{" "}
            {data.submissions_open ? "open" : "paused"}.
          </h3>
          <ApiForm
            action="settings"
            fields={[]}
            extra={{ enabled: !data.submissions_open }}
            confirmation={`I want to ${data.submissions_open ? "pause" : "reopen"} contributor submissions.`}
            label={
              data.submissions_open ? "Pause submissions" : "Reopen submissions"
            }
          />
        </div>
      )}
    </div>
  );
}
