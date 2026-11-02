import { createHash, timingSafeEqual } from "node:crypto";
import { serviceClient } from "@/lib/server/supabase";
import { fail, HttpError } from "@/lib/server/security";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) throw new HttpError(503, "Job not configured.");
    const digest = (s: string) => createHash("sha256").update(s).digest();
    if (!timingSafeEqual(digest(`Bearer ${secret}`), digest(request.headers.get("authorization") || ""))) throw new HttpError(401, "Unauthorized.");
    const db = serviceClient();
    const due = await db.rpc("claim_evidence_cleanup");
    if (due.error) throw new HttpError(503, "Cleanup unavailable.");
    let deleted = 0, failed = 0;
    for (const row of due.data || []) {
      const removed = row.object_path ? await db.storage.from("bhandara-evidence").remove([row.object_path]) : { error: null };
      if (removed.error) { failed++; continue; }
      const finished = await db.rpc("finish_evidence_cleanup", { evidence_id: row.id });
      if (finished.error) failed++; else deleted++;
    }
    return Response.json({ ok: failed === 0, deleted, failed }, { status: failed ? 503 : 200 });
  } catch (error) { return fail(error); }
}

// Vercel Cron issues GET requests; both methods share the same secret check.
export const GET = POST;
