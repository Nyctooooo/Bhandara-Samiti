import { identity, serviceClient } from "@/lib/server/supabase";
import {
  assertOrigin,
  fail,
  HttpError,
  rateLimit,
} from "@/lib/server/security";
import { uuid, text } from "@/lib/domain";
import { normalizeImage } from "@/lib/image-processing";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const who = await identity();
    if (!who) throw new HttpError(401, "Sign in to add photos.");
    if (!who.access?.contributor)
      throw new HttpError(403, "Verified contributor access is required.");
    await rateLimit("upload", who.user.id, 10, 600);
    const reader = request.body?.getReader();
    if (!reader) throw new HttpError(400, "Choose an image.");
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 6 * 1024 * 1024) {
        await reader.cancel();
        throw new HttpError(413, "Upload exceeds 5 MB.");
      }
      chunks.push(value);
    }
    const body = new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": request.headers.get("content-type") || "" },
      body: Buffer.concat(chunks),
    });
    const form = await body.formData();
    if (
      [...form.keys()].some((k) => !["listing_id", "alt", "file"].includes(k))
    )
      throw new HttpError(422, "Unexpected upload fields.");
    const id = uuid.parse(form.get("listing_id")),
      alt = text(1, 200).parse(form.get("alt")),
      file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(422, "Choose an image.");
    const own = await who.db
      .from("bhandaras")
      .select("id,status")
      .eq("id", id)
      .eq("contributor_id", who.user.id)
      .maybeSingle();
    if (
      own.error ||
      !own.data ||
      !["draft", "changes_requested"].includes(own.data.status)
    )
      throw new HttpError(
        403,
        "Photos can only be added to your editable drafts.",
      );
    let processed: Buffer;
    try {
      processed = await normalizeImage(
        Buffer.from(await file.arrayBuffer()),
        file.name,
        file.type,
      );
    } catch (e) {
      throw new HttpError(
        422,
        e instanceof Error && e.message.startsWith("Use a still")
          ? e.message
          : "Use a valid still JPEG, PNG, WebP or AVIF smaller than 5 MB and 16 megapixels.",
      );
    }
    const db = serviceClient(),
      path = `${who.user.id}/${id}/${crypto.randomUUID()}.webp`;
    const uploaded = await db.storage
      .from("bhandara-media")
      .upload(path, processed, { contentType: "image/webp", upsert: false });
    if (uploaded.error)
      throw new HttpError(
        503,
        "The photo could not be uploaded. Please try again.",
      );
    const record = await db.rpc("register_image", {
      actor: who.user.id,
      listing_id: id,
      object_path: path,
      alt,
    });
    if (record.error) {
      await db.storage.from("bhandara-media").remove([path]);
      throw new HttpError(
        409,
        "The listing changed or already has five photos. Refresh before trying again.",
      );
    }
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
