"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { requestPosition } from "./destination-map";
import type { Capture } from "@/lib/evidence";
import { translate, type Locale } from "@/lib/messages";

function ui(text: string): string {
  const locale: Locale =
    typeof document !== "undefined" && document.documentElement.lang === "hi"
      ? "hi"
      : "en";
  return translate(locale, text);
}

export function EvidenceUpload({ listingId }: { listingId: string }) {
  const [capture, setCapture] = useState<Capture | null>(null), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const router = useRouter();
  return <form className="stack" onSubmit={async (e) => {
    e.preventDefault(); const form = e.currentTarget; setBusy(true);
    try {
      const data = new FormData(form); data.set("listing_id", listingId);
      if(capture) data.set("capture", JSON.stringify(capture));
      const r = await fetch("/api/evidence", { method: "POST", body: data, signal: AbortSignal.timeout(30000) });
      if(!r.ok) throw new Error((await r.json()).error || ui("Evidence upload failed."));
      form.reset(); setCapture(null); setMessage(ui("Private evidence saved.")); router.refresh();
    } catch(e) { setMessage((e as Error).message); } finally { setBusy(false); }
  }}>
    <h3>{ui("Step 4 — Private verification evidence")}</h3>
    <p>{ui("Selecting a photo requests your current location once, privately. You can decline and still upload. Upload a current photo of the meal or serving place. Evidence is visible only to you and authorized reviewers, never visitors. It is not used for model training. Metadata is removed.")}</p>
    <p>{ui("One-time evidence is deleted after the event or final rejection. Regular-service evidence is deleted after approval or rejection. Abandoned uploads are cleaned up automatically. Your optional capture location is deleted with it.")}</p>
    <label className="field">{ui("Take / upload on-spot photo")}<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" capture="environment" required disabled={busy} onChange={async (e) => {
      setCapture(null); setMessage(""); if (!e.target.files?.length) return; setBusy(true);
      try { const p = await requestPosition(); setCapture({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, timestamp: new Date(p.timestamp).toISOString() }); setMessage(p.coords.accuracy > 100 ? ui("Private location attached with low accuracy. This is a signal, not proof.") : ui("Private location attached for reviewers. It does not change the destination.")); } catch { setMessage(ui("No capture location attached. You can still upload the photo and submit for review.")); } finally { setBusy(false); }
    }} /><small>{ui("Up to 5 MB; three private images per draft.")}</small></label>
    {capture && <button type="button" className="text-link" onClick={() => setCapture(null)}>{ui("Remove capture location")}</button>}
    <button className="btn" disabled={busy}>{busy ? ui("Working…") : ui("Save private evidence")}</button><p role="status">{message}</p>
  </form>;
}
