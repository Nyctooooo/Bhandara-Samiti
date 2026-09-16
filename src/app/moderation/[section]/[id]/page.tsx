import { StaffReview } from "@/components/staff-review";
export default function Review(props: { params: Promise<{section:string;id:string}> }) { return <StaffReview {...props} moderation />; }
