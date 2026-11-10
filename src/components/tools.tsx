"use client";
import { useState } from "react";
import { translate, type Locale } from "@/lib/messages";
import { UseLocationButton } from "./visitor-location";
export function MotionControl({ locale = "en" }: { locale?: Locale }) {
  const [paused, setPaused] = useState(false);
  return (
    <button
      className="motion-control"
      type="button"
      aria-pressed={paused}
      onClick={() => {
        const next = !paused;
        setPaused(next);
        document.documentElement.dataset.motion = next ? "off" : "on";
      }}
    >
      {paused
        ? translate(locale, "Play decorative motion")
        : translate(locale, "Pause decorative motion")}
    </button>
  );
}
export function LocateButton() {
  return <UseLocationButton revealResultsOnSuccess />;
}
export function WhatsAppShare({ title, locale = "en" }: { title: string; locale?: Locale }) {
  return (
    <button
      type="button"
      className="btn outline"
      onClick={() => {
        const text = `${title}\n${location.href}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      }}
    >
      {translate(locale, "Share on WhatsApp ↗")}
    </button>
  );
}
export function ShareButton({ title, locale = "en" }: { title: string; locale?: Locale }) {
  const [message, setMessage] = useState("");
  return (
    <>
      <button
        className="btn outline"
        onClick={async () => {
          try {
            if (navigator.share) {
              await navigator.share({ title, url: location.href });
            } else {
              await navigator.clipboard.writeText(location.href);
              setMessage(translate(locale, "Link copied."));
            }
          } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError"))
              setMessage(translate(locale, "Copy the link from your address bar to share."));
          }
        }}
      >
        {translate(locale, "Share this table ↗")}
      </button>
      <span role="status">{message}</span>
    </>
  );
}
