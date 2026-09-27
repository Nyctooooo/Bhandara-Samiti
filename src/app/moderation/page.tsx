import { ReviewQueue } from "@/components/staff-review";

export default function ModerationDashboard({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  return (
    <ReviewQueue
      section="bhandaras"
      searchParams={searchParams}
      moderation
      dashboard
    />
  );
}
