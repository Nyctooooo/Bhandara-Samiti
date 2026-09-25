import { identity, serviceClient } from "@/lib/server/supabase";
import { fail, HttpError, rateLimit } from "@/lib/server/security";
import { uuid } from "@/lib/domain";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const who = await identity();
    if (!who?.access?.moderator || !who.access.adminPassword || !who.access.sessionActive) throw new HttpError(404, "Evidence unavailable.");
    await rateLimit("read-evidence", who.user.id, 60, 300);
    const id = uuid.parse((await params).id);
    // Session-bound RLS authorizes the row BEFORE any service-role storage access.
    const row = await who.db.from("submission_evidence").select("object_path,state").eq("id", id).maybeSingle();
    if (row.error || row.data?.state !== "available" || !row.data.object_path) throw new HttpError(404, "Evidence unavailable.");
    const image = await serviceClient().storage.from("bhandara-evidence").download(row.data.object_path);
    if (image.error || !image.data) throw new HttpError(404, "Evidence unavailable.");
    return new Response(image.data, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": 'inline; filename="private-evidence.webp"' } });
  } catch (error) { return fail(error); }
}
