import { requireAdmin } from "@/lib/server/guards";
import { ApiForm } from "@/components/forms";
import { PageTitle, Unavailable } from "@/components/shell";
export default async function Settings() {
  const who = await requireAdmin();
  const { data, error } = await who.db
    .from("site_settings")
    .select("submissions_open, auto_verify")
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
        <>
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
          <div className="form-panel stack">
            <h3>
              Location-verified publishing is{" "}
              {data.auto_verify ? "on" : "off"}.
            </h3>
            <p>
              When on, a verified contributor&apos;s submission publishes itself
              if an evidence photo was taken within 150 m of the pin, with
              accuracy under 100 m, in the last 6 hours. Everything else still
              waits for review, and every automatic approval is recorded in the
              audit trail with no human actor.
            </p>
            <p className="muted">
              This proves the photo was taken at the serving point recently. It
              does not prove the photo shows a bhandara.
            </p>
            <ApiForm
              action="settings"
              fields={[]}
              extra={{ enabled: data.submissions_open, auto_verify: !data.auto_verify }}
              confirmation={`I want to turn location-verified publishing ${data.auto_verify ? "off" : "on"}.`}
              label={
                data.auto_verify
                  ? "Turn automatic publishing off"
                  : "Turn automatic publishing on"
              }
            />
          </div>
        </>
      )}
    </div>
  );
}
