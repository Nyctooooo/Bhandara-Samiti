import Link from "next/link";
import { PageTitle } from "./shell";

export function ApplicationFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="application-editorial">
      <aside className="application-intro">
        <span className="mono">CONTRIBUTOR APPLICATION</span>
        <h2>
          BECOME A<br />
          TRUSTED
          <br />
          CONTRIBUTOR.
        </h2>
        <p>
          Good information is part of the meal. Help your community find a place
          at the table.
        </p>
        <div className="application-checklist">
          <h3 className="mono">BEFORE YOU APPLY</h3>
          <ol>
            <li>Verify what you publish</li>
            <li>Use exact entrances and landmarks</li>
            <li>Close listings when service ends</li>
            <li>Correct mistakes quickly</li>
          </ol>
        </div>
        <p className="mono">
          APPLICATIONS ARE REVIEWED BEFORE PUBLISHING ACCESS IS ENABLED.
        </p>
      </aside>
      <div className="application-form stack">
        <PageTitle
          eyebrow="MANY HANDS. ONE TABLE."
          title={
            <>
              PUT GOOD FOOD
              <br />
              ON THE MAP.
            </>
          }
        />
        <div className="application-commitment">
          <span className="eyebrow">THE CONTRIBUTOR COMMITMENT</span>
          <p>
            Verify carefully. Publish clearly. Keep your information current.
          </p>
        </div>
        {children}
        <Link className="btn outline" href="/join">
          ← Back to the Samiti
        </Link>
      </div>
    </div>
  );
}
