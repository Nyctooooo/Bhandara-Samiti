import Link from "next/link";
import { PageTitle } from "@/components/shell";
export const metadata = { title: "Join the Samiti" };
export default function Join() {
  return (
    <div className="section stack join-page">
      <div className="join-intro">
        <PageTitle eyebrow="MANY HANDS. ONE TABLE." title="JOIN THE SAMITI.">
          <p className="join-deck">Good information is part of the meal.</p>
          <p>
            Know a community serving food? Help students find it. Apply to
            become a verified contributor.
          </p>
        </PageTitle>
        <aside className="join-statement">
          <span className="mono">DELHI / COMMUNITY TABLE</span>
          <p className="display">
            PEOPLE
            <br />
            MAKE
            <br />
            THE MAP.
          </p>
          <span className="mono">VERIFY / PUBLISH / UPDATE</span>
        </aside>
      </div>
      <section className="stack help-section">
        <div className="spread">
          <h2>HOW YOU CAN HELP.</h2>
          <span className="eyebrow">MANY HANDS. ONE TABLE.</span>
        </div>
        <div className="help-cards">
          <article>
            <span className="eyebrow">01 / VERIFY</span>
            <h3>Check before they travel.</h3>
            <p>
              Confirm whether a bhandara is actually serving before students
              travel.
            </p>
          </article>
          <article>
            <span className="eyebrow">02 / PUBLISH</span>
            <h3>Make it easy to find.</h3>
            <p>Add clear location, entrance, timing and access details.</p>
          </article>
          <article>
            <span className="eyebrow">03 / KEEP IT FRESH</span>
            <h3>Good information moves.</h3>
            <p>Update, close or correct listings as conditions change.</p>
          </article>
        </div>
      </section>
      <div className="two join-lower">
        <div className="join-eligibility stack">
          <span className="mono">ACCURACY &gt; SPEED</span>
          <h2>WHO SHOULD JOIN?</h2>
          <p>
            Know a community serving food? Help students find it. Apply to
            become a verified contributor.
          </p>
          <p>
            Prefer to follow along? Join area alerts for new approved listings
            and serving confirmations.
          </p>
          <Link href="/alerts" className="text-link">
            Join the alerts →
          </Link>
        </div>
        <div className="form-panel stack join-ready">
          <span className="eyebrow">YOUR NEXT STEP</span>
          <h2>READY TO HELP?</h2>
          <p>Applications are reviewed before publishing access is enabled.</p>
          <ol className="stack pl-6 list-decimal">
            <li>
              Sign in with your email and tell us about your organization.
            </li>
            <li>
              The Samiti reviews your application and verifies your contributor
              account.
            </li>
            <li>Add a bhandara or regular service. Submit it for review.</li>
            <li>
              Once approved, it appears in nearby discovery. Keep its serving
              status up to date.
            </li>
          </ol>
          <Link href="/contributor/apply" className="btn">
            Start contributor application →
          </Link>
          <Link href="/guidelines" className="text-link">
            Read contributor principles →
          </Link>
          <Link href="/moderator-apply" className="text-link">
            Help moderate Bhandara Samiti →
          </Link>
          <Link href="/contributor" className="text-link">
            Already a member? Open your workspace →
          </Link>
        </div>
      </div>
    </div>
  );
}
