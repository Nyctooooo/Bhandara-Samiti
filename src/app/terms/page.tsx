import { PageTitle } from "@/components/shell";
export const metadata = { title: "Terms of use" };
export default function Terms() {
  return (
    <div className="section stack">
      <PageTitle
        eyebrow="USING BHANDARA SAMITI"
        title="A SHARED UNDERSTANDING."
      />
      <div className="prose">
        <p>
          The operator must review and finalize these terms, its legal identity
          and applicable jurisdiction before public launch.
        </p>
        <h2>Community information</h2>
        <p>
          Bhandara Samiti helps people discover free and low-cost meals. Schedules and
          availability can change. Review the latest information before
          travelling; hosts manage food preparation, access and serving at their
          own venues.
        </p>
        <h2>Responsible participation</h2>
        <p>
          Provide accurate information, respect others’ privacy and upload only
          media you have permission to use. Do not impersonate organizers,
          submit misleading reports or try to gain unauthorized access.
        </p>
        <h2>Contributor review</h2>
        <p>
          Contributor verification grants permission to submit listings for
          review. It does not grant publishing or admin access. The team may
          request changes, reject misleading information or suspend accounts
          that breach community guidelines.
        </p>
        <h2>Optional creator support</h2>
        <p>
          Creator support is voluntary and separate from food access. Any
          payment takes place with the external payment provider under its own
          terms. Finding food here stays free.
        </p>
        <h2>Questions</h2>
        <p>
          Use the contact page for questions about the platform and the report
          link on a listing for inaccurate meal information.
        </p>
      </div>
    </div>
  );
}
