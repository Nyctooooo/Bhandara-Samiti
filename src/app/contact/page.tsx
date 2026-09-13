import { headers } from "next/headers";
import { PageTitle } from "@/components/shell";
import { ApiForm } from "@/components/forms";
export const metadata = { title: "Contact" };
export default async function Contact() {
  const nonce = (await headers()).get("x-nonce") || "";
  return (
    <div className="section stack">
      <PageTitle eyebrow="TALK TO THE SAMITI" title="LET’S HEAR IT.">
        <p>
          Have a question, an idea or a community story? Leave a message for the
          team.
        </p>
      </PageTitle>
      <div className="workspace-grid">
        <div className="form-panel">
          <ApiForm
            url="/api/public/contact"
            publicKind="contact"
            nonce={nonce}
            label="Send message →"
            success="Message received. The Samiti will review it."
            fields={[
              {
                name: "name",
                label: "Your name",
                minLength: 2,
                maxLength: 100,
              },
              { name: "email", label: "Email", type: "email", maxLength: 254 },
              {
                name: "subject",
                label: "Subject",
                minLength: 3,
                maxLength: 150,
                wide: true,
              },
              {
                name: "message",
                label: "Your message",
                type: "textarea",
                minLength: 10,
                maxLength: 4000,
                wide: true,
              },
            ]}
          />
        </div>
        <aside className="aside-card">
          <h3>Information changed?</h3>
          <p>
            Use “Report incorrect information” on a listing so the team can find
            and review the right meal quickly.
          </p>
          <p className="muted">
            Messages and contact details are private to the moderation team.
          </p>
        </aside>
      </div>
    </div>
  );
}
