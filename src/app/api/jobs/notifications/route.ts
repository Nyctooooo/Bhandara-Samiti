import { timingSafeEqual, createHash } from "node:crypto";
import webpush from "web-push";
import { serviceClient } from "@/lib/server/supabase";
import { pushSchema } from "@/lib/push";
import { fail, HttpError } from "@/lib/server/security";
export const runtime = "nodejs";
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
    const db = serviceClient();
    const maintenance = await db.rpc("maintenance");
    if (maintenance.error) throw new HttpError(503, "Queue maintenance failed.");
    if (
      !process.env.VAPID_PRIVATE_KEY ||
      !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
      !process.env.VAPID_SUBJECT
    )
      throw new HttpError(503, "Push delivery is not configured.");
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT,
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY,
    );
    const { data, error } = await db.rpc("claim_push_jobs");
    if (error) throw new HttpError(503, "Queue unavailable.");
    const jobs = data as {
      id: string;
      title: string;
      slug: string | null;
      subscriptions: unknown[];
    }[];
    let delivered = 0;
    // Five jobs and at most five devices per job keep each batch bounded.
    for (let offset = 0; offset < jobs.length; offset += 5) {
      const outcomes = await Promise.allSettled(
        jobs.slice(offset, offset + 5).map(async (job) => {
          let sent = 0;
          let failed = false;
          await Promise.all(
            job.subscriptions.slice(0, 5).map(async (raw) => {
              const parsed = pushSchema.safeParse(raw);
              if (!parsed.success) return;
              try {
                await webpush.sendNotification(
                  parsed.data,
                  JSON.stringify({
                    title: job.title,
                    url: job.slug ? `/bhandaras/${job.slug}` : "/alerts",
                  }),
                  { TTL: 1800, timeout: 5000 },
                );
                sent++;
              } catch (e) {
                const status = (e as { statusCode?: number }).statusCode;
                if (status === 404 || status === 410) {
                  await db.rpc("expire_push", {
                    endpoint: parsed.data.endpoint,
                  });
                } else {
                  failed = true;
                }
              }
            }),
          );
          const success = sent > 0 && !failed;
          const saved = await db.rpc("finish_push_job", {
            job_id: job.id,
            success,
          });
          if (saved.error)
            throw new HttpError(503, "Queue acknowledgement failed.");
          if (success) delivered++;
        }),
      );
      if (outcomes.some((result) => result.status === "rejected"))
        throw new HttpError(503, "Queue acknowledgement failed.");
    }
    return Response.json({ ok: true, processed: jobs.length, delivered });
  } catch (error) {
    return fail(error);
  }
}

// Vercel Cron issues GET requests; both methods share the same secret check.
export const GET = POST;
