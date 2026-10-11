import { PageTitle } from "@/components/shell";
export const metadata = { title: "Community guidelines" };
export default function Guidelines() {
  return (
    <div className="section stack">
      <PageTitle
        eyebrow="GOOD PEOPLE / GOOD INFORMATION"
        title="LOOK AFTER THE TABLE."
      />
      <div className="prose">
        <h2>For every visitor</h2>
        <p>
          Everyone is welcome. Respect hosts and volunteers, follow the queue
          and local venue customs, and take only what you need. Check times and
          recent confirmations before travelling.
        </p>
        <h2>For contributors</h2>
        <p>
          Only list genuine free or low-cost community meals. Use a precise serving point
          and accurate schedule. Get permission before uploading someone’s
          photo. Don’t publish personal phone numbers, private documents or
          unrelated promotional material.
        </p>
        <h2>Keep serving information honest</h2>
        <p>
          Confirm serving only when you know food is available. Mark a session
          ended when it finishes. Submit changes to your listing for review; the
          approved version remains visible until a replacement is approved.
        </p>
        <h2>When something is wrong</h2>
        <p>
          Use the report link on the listing. Include the detail that changed so
          the team can investigate. Repeatedly misleading submissions may lead
          to suspension or revoked contributor access.
        </p>
      </div>
    </div>
  );
}
