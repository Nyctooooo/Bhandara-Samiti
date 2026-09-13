import { Finder } from "@/components/finder";
import { PageTitle } from "@/components/shell";
import { filterSchema } from "@/lib/domain";
export const metadata = { title: "Regular places" };
export default function Regular() {
  return (
    <>
      <div className="section">
        <PageTitle eyebrow="REGULAR PLACES" title="SOME TABLES OPEN EVERY DAY.">
          <p>
            Recurring langar and community meals. A regular schedule is a plan;
            check the latest serving confirmation before travelling.
          </p>
        </PageTitle>
      </div>
      <Finder filters={filterSchema.parse({ regular: "true" })} />
    </>
  );
}
