import { headers } from "next/headers";
import { ModeratorApplicationForm } from "@/components/moderator-application-form";

export default async function ModeratorApplyPage() {
  return (
    <div className="section">
      <ModeratorApplicationForm nonce={(await headers()).get("x-nonce") || ""} />
    </div>
  );
}
