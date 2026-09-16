import { redirect } from "next/navigation";
import { identity } from "@/lib/server/supabase";
import { MFAForm } from "@/components/auth";
export default async function Page(){
 const who=await identity();
 if(!who?.access?.adminEligible||!who.access.adminPassword||!who.access.sessionActive) redirect("/moderation/login");
 if(who.access.moderator) redirect("/moderation");
 return <div className="auth form-panel stack"><h1>VERIFY YOUR AUTHENTICATOR.</h1><MFAForm destination="/moderation"/></div>;
}
