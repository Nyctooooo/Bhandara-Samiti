import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { identity } from "@/lib/server/supabase";
import { AdminLoginForm } from "@/components/admin/login";
export default async function Page(){
 const who=await identity();
 if(who?.access?.moderator) redirect("/moderation");
 if(who?.access?.adminPassword&&who.access.sessionActive) redirect("/moderation/mfa");
 return <div className="auth form-panel stack"><span className="mono">SAMITI / MODERATION</span><h1>MODERATOR SIGN IN.</h1><p>Password sign-in and an authenticator are required.</p><AdminLoginForm nonce={(await headers()).get("x-nonce")||""}/></div>;
}
