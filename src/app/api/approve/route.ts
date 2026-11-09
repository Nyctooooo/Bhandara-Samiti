import { NextResponse } from "next/server";
import { origin, publicClient } from "@/lib/server/supabase";
import { isConfirmToken } from "@/lib/confirm";

export const runtime = "nodejs";

/**
 * Public endpoint behind the one-tap approval form. The token is the credential
 * and the database enforces single use, expiry and pending-only, so this
 * handler only forwards the decision.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  if (!isConfirmToken(token)) {
    return NextResponse.json({ error: "Invalid approval request." }, { status: 422 });
  }

  const { error } = await publicClient().rpc("approve_contributor_via_link", {
    link_token: token,
  });

  const destination = new URL(`/approve/${token}`, origin());
  destination.searchParams.set(error ? "error" : "done", "1");
  return NextResponse.redirect(destination, { status: 303 });
}
