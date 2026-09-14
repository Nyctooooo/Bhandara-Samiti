import { ListingEditor } from "../../src/components/listing-editor";
import { MediaManager } from "../../src/components/media";
import { Header, Footer, PageTitle } from "../../src/components/shell";

// Real client components, synthetic listing reference, write-denying fixture server.
export function ContributorFixture() {
  return <>
    <div style={{ background: "#f3d698", color: "#221326", padding: 12 }}>DESIGN FIXTURE · Contributor editor components · No account access or live writes</div>
    <div className="shell">
      <Header />
      <main id="main" className="section stack">
        <PageTitle eyebrow="CONTRIBUTOR / COMPONENT REVIEW" title="MAKE ROOM AT THE TABLE." />
        <div className="workspace-grid">
          <div className="form-panel"><ListingEditor regular /></div>
          <aside className="aside-card"><h3>A useful listing is a clear one.</h3><p>Use an exact address and serving time. Add a landmark and let visitors know what to expect.</p></aside>
        </div>
        <div className="form-panel stack"><h2>Listing photos</h2><MediaManager listingId="00000000-0000-4000-8000-000000000001" images={[]} editable /></div>
      </main>
      <Footer />
    </div>
  </>;
}
