import { createHash, timingSafeEqual } from "node:crypto";
import { serviceClient } from "@/lib/server/supabase";
import { fail, HttpError } from "@/lib/server/security";
export const runtime = "nodejs";
/**
 * Archives one-off bhandaras whose serving window ended more than six hours ago.
 * Recurring meals are untouched. Vercel cron calls this daily, after the
 * evidence job.
 */
export async function POST(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) throw new HttpError(503, "Job not configured.");
    const expected = createHash("sha256").update(`Bearer ${secret}`).digest();
    const supplied = createHash("sha256")
      .update(request.headers.get("authorization") || "")
      .digest();
    if (!timingSafeEqual(expected, supplied))
      throw new HttpError(401, "Unauthorized.");
    const { data, error } = await serviceClient().rpc("expire_finished_events", {
      grace_hours: 6,
    });
    if (error) throw new HttpError(503, "Archive job failed.");
    return Response.json({ ok: true, archived: data ?? 0 });
  } catch (error) {
    return fail(error);
  }
}

// Vercel Cron issues GET requests; both methods share the same secret check.
export const GET = POST;
