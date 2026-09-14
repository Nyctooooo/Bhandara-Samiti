import { ListingEditor } from "../../src/components/listing-editor";
import { MediaManager } from "../../src/components/media";
import { Header, Footer, PageTitle } from "../../src/components/shell";
import { ApplicationFrame } from "../../src/components/application-frame";
import { ApiForm } from "../../src/components/forms";

// Real client components, synthetic listing reference, write-denying fixture server.
export function ContributorFixture() {
  if (location.pathname === "/contributor/apply")
    return (
      <div className="shell">
        <Header />
        <main id="main" className="section">
          <p className="notice info">
            DESIGN FIXTURE · Application presentation · Live writes disabled
          </p>
          <ApplicationFrame>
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
          </ApplicationFrame>
        </main>
        <Footer />
      </div>
    );
  return (
    <>
      <div style={{ background: "#f3d698", color: "#221326", padding: 12 }}>
        DESIGN FIXTURE · Contributor editor components · No account access or
        live writes
      </div>
      <div className="shell">
        <Header />
        <main id="main" className="section stack">
          <PageTitle
            eyebrow="CONTRIBUTOR / COMPONENT REVIEW"
            title="MAKE ROOM AT THE TABLE."
          />
          <div className="workspace-grid">
            <div className="form-panel">
              <ListingEditor regular />
            </div>
            <aside className="aside-card">
              <h3>A useful listing is a clear one.</h3>
              <p>
                Use an exact address and serving time. Add a landmark and let
                visitors know what to expect.
              </p>
            </aside>
          </div>
          <div className="form-panel stack">
            <h2>Listing photos</h2>
            <MediaManager
              listingId="00000000-0000-4000-8000-000000000001"
              images={[]}
              editable
            />
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}
