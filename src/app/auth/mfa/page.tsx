import { redirect } from "next/navigation";
export default function LegacyMFA() {
  redirect("/admin/mfa");
}
