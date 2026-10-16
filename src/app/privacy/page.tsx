import Link from "next/link";
import { PageTitle } from "@/components/shell";
export const metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <div className="section stack">
      <PageTitle eyebrow="YOUR INFORMATION" title="KEEPING THINGS PRIVATE." />
      <div className="prose">
        <p>
          This page describes the application’s data handling. The operator must
          finalize its identity, retention schedule and contact details before
          public launch.
        </p>
        <h2>What the service uses</h2>
        <p>
          Browsing meals needs no account. Signing in uses an email address and
          session cookies. Contributor applications include an organization,
          contact phone and explanation of community work. Reports and messages
          include the contact details you provide.
        </p>
        <h2>Location and notifications</h2>
        <p>
          Public meal discovery uses written venue addresses and area labels.
          It does not request your device location or use stored venue pins for
          distance ranking. Contributor location evidence is private to reviewers.
          Area preferences and optional device notification subscriptions are saved
          to deliver updates. Opening an address search sends the written location
          query to Google Maps in a separate tab.
        </p>
        <h2>What is public</h2>
        <p>
          Approved meal information, organizer names and reviewed photos are
          public. Application contact details, reports, messages and admin notes
          are restricted. Uploaded photos are decoded and re-encoded to remove
          original metadata, including GPS data.
        </p>
        <h2>Service providers and storage</h2>
        <p>
          The platform uses Supabase for authentication, database records and
          private media storage, and Cloudflare Turnstile for form verification.
          The website is hosted on Vercel. Device alerts use your browser’s
          push service. Opening address search or creator support takes you to
          a separate service.
        </p>
        <h2>Cookies and retention</h2>
        <p>
          Session cookies support sign-in. The application does not include
          advertising trackers. In-app notifications expire after 90 days and
          rate-limit buckets after two days. Contributor records, messages and
          audit trails require an operator-approved retention schedule before
          launch.
        </p>
        <h2>Your choices</h2>
        <p>
          Pause alerts, remove a device or sign out everywhere from your
          account. Contact the team to request access, correction or deletion of
          your information.
        </p>
        <Link href="/contact" className="text-link">
          Contact the Samiti →
        </Link>
      </div>
    </div>
  );
}
