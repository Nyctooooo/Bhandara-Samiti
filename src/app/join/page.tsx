import Image from "next/image";
import Link from "next/link";
import { PageTitle } from "@/components/shell";
export const metadata = { title: "Join the Samiti" };
export default function Join() {
  return (
    <div className="section stack">
      <PageTitle
        eyebrow="MANY HANDS. ONE TABLE."
        title="PUT GOOD FOOD ON THE MAP."
      >
        <p>
          Know a community serving food? Help students find it. Apply to become
          a verified contributor.
        </p>
      </PageTitle>
      <div className="two">
        <div className="form-panel stack">
          <h2>HOW IT WORKS.</h2>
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
            Apply to contribute →
          </Link>
          <Link href="/contributor" className="text-link">
            Already a member? Open your workspace →
          </Link>
        </div>
        <div className="poster violet">
          <Image
            src="/art/serving-stack.png"
            width={340}
            height={300}
            alt=""
            className="float-art"
          />
          <h2>
            A LITTLE HELP.
            <br />A FULLER TABLE.
          </h2>
          <p>
            Prefer to follow along? Join area alerts for new approved listings
            and serving confirmations.
          </p>
          <Link href="/alerts" className="btn lime">
            Join the alerts →
          </Link>
        </div>
      </div>
    </div>
  );
}
