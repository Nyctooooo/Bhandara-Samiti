import { ReviewQueue } from "@/components/staff-review";

export default function Queue(props: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  return <ReviewQueue {...props} />;
}
