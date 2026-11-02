import { NextResponse } from "next/server";
import { origin, publicClient } from "@/lib/server/supabase";
import { isConfirmResponse, isConfirmToken } from "@/lib/confirm";

export const runtime = "nodejs";

/**
 * Public endpoint behind the one-tap confirmation form. The token is the
 * credential, it is single-use, and the database enforces the serving window —
 * this handler only forwards the answer.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  const response = form?.get("response");

  if (!isConfirmToken(token) || !isConfirmResponse(response)) {
    return NextResponse.json(
      { error: "Invalid confirmation request." },
      { status: 422 },
    );
  }

  const { error } = await publicClient().rpc("confirm_serving_via_link", {
    link_token: token,
    ended: response === "not_serving",
  });

  const destination = new URL(`/confirm/${token}`, origin());
  if (error) destination.searchParams.set("error", "1");
  else destination.searchParams.set("done", response);

  return NextResponse.redirect(destination, { status: 303 });
}
