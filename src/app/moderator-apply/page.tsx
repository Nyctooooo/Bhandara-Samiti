import { headers } from "next/headers";
import { PageTitle } from "@/components/shell";
import { ModeratorApplicationForm } from "@/components/moderator-application-form";

export default async function ModeratorApplyPage() {
  return (
    <main id="main" className="section">
      <div className="application-editorial">
        <aside className="application-intro">
          <span className="mono">MODERATOR APPLICATION</span>
          <h2>HELP KEEP<br />THE TABLE<br /><em>TRUSTED.</em></h2>
          <p>Bring care, judgment and a little time to the people keeping community meals findable and reliable.</p>
          <p className="mono">APPLICATIONS ARE REVIEWED BY THE OWNER.</p>
        </aside>
        <div className="application-form stack">
          <PageTitle eyebrow="MANY HANDS. CLEAR INFORMATION." title={<>HELP THE<br />SAMITI.</>} />
          <div className="application-commitment">
            <span className="eyebrow">A RESPONSIBLE ROLE</span>
            <p>Moderators handle private contributor information and community trust. This application is separate from contributor registration.</p>
          </div>
          <ModeratorApplicationForm nonce={(await headers()).get("x-nonce") || ""} />
        </div>
      </div>
    </main>
  );
}