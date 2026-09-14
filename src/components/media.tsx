"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function MediaManager({
  listingId,
  images,
  editable,
}: {
  listingId: string;
  images: { id: string; alt: string }[];
  editable: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <div className="stack">
      <div className="media-grid">
        {images.map((img) => (
          <div key={img.id} className="stack-sm">
            <Image
              src={`/api/media/${img.id}`}
              alt={img.alt}
              width={600}
              height={450}
              unoptimized
            />
            {editable && (
              <button
                className="btn outline"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const r = await fetch(`/api/media/${img.id}`, {
                      method: "DELETE",
                      signal: AbortSignal.timeout(15000),
                    });
                    if (!r.ok) throw new Error("Could not remove this photo.");
                    setMessage("Photo removed.");
                    router.refresh();
                  } catch (e) {
                    setMessage(
                      e instanceof Error ? e.message : "Please try again.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Remove photo
              </button>
            )}
          </div>
        ))}
      </div>
      {editable && images.length < 5 && (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            setBusy(true);
            setMessage("");
            try {
              const data = new FormData(form);
              data.set("listing_id", listingId);
              const response = await fetch("/api/media", {
                method: "POST",
                body: data,
                signal: AbortSignal.timeout(30000),
              });
              const r = await response.json();
              if (!response.ok) throw new Error(r.error);
              form.reset();
              setMessage("Photo saved.");
              router.refresh();
            } catch (e) {
              setMessage(
                e instanceof Error
                  ? e.message
                  : "Upload failed. Please try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="field">
            Choose photo
            <input
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              required
            />
            <small>
              Up to 5 photos. Each must be below 5 MB and 16 megapixels, and at
              least 200 × 200 px. Metadata is removed.
            </small>
          </label>
          <label className="field">
            Describe the photo
            <input name="alt" maxLength={200} required />
          </label>
          <button className="btn" disabled={busy}>
            {busy ? "Uploading…" : "Add photo →"}
          </button>
        </form>
      )}
      {!images.length && !editable && (
        <p className="muted">No photos were added.</p>
      )}
      <p role="status">{message}</p>
    </div>
  );
}
