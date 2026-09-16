import { identity, serviceClient } from "@/lib/server/supabase";
import {
  assertOrigin,
  fail,
  HttpError,
  rateLimit,
} from "@/lib/server/security";
import { uuid } from "@/lib/domain";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = uuid.parse((await params).id);
    const who = await identity();
    const db = serviceClient();
    const { data, error } = await db.rpc("media_path", {
      image_id: id,
      actor: who?.user.id ?? null,
      admin_access: who?.access?.moderator ?? false,
    });
    if (error || !data) throw new HttpError(404, "Image unavailable.");
    const image = await db.storage.from("bhandara-media").download(data);
    if (image.error || !image.data)
      throw new HttpError(404, "Image unavailable.");
    return new Response(image.data, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": 'inline; filename="meal.webp"',
      },
    });
  } catch (error) {
    return fail(error);
  }
}
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertOrigin(request);
    const id = uuid.parse((await params).id);
    const who = await identity();
    if (!who) throw new HttpError(401, "Sign in to continue.");
    if (!who.access?.contributor)
      throw new HttpError(403, "Verified contributor required.");
    await rateLimit("remove-image", who.user.id, 20, 600);
    const db = serviceClient();
    const { data, error } = await db.rpc("remove_image", {
      actor: who.user.id,
      image_id: id,
    });
    if (error || !data)
      throw new HttpError(403, "This image cannot be removed.");
    const storage = await db.storage.from("bhandara-media").remove([data]);
    if (storage.error)
      console.error(
        JSON.stringify({
          event: "orphan_media_cleanup_required",
          image_id: id,
        }),
      );
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
