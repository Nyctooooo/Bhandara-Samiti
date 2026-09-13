"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function MotionControl() {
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
      {paused ? "Play decorative motion" : "Pause decorative motion"}
    </button>
  );
}
export function LocateButton() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn"
        disabled={busy}
        onClick={() => {
          if (!navigator.geolocation) {
            setMessage(
              "Location is unavailable. Choose a campus or area below.",
            );
            return;
          }
          setBusy(true);
          navigator.geolocation.getCurrentPosition(
            (p) => {
              router.push(
                `/bhandaras?lat=${p.coords.latitude.toFixed(4)}&lng=${p.coords.longitude.toFixed(4)}&radius=3`,
              );
              setBusy(false);
            },
            () => {
              setMessage(
                "Location wasn’t shared. You can still choose a campus below.",
              );
              setBusy(false);
            },
            { timeout: 10000, maximumAge: 60000, enableHighAccuracy: false },
          );
        }}
      >
        {busy ? "Finding your location…" : "Find food near me →"}
      </button>
      {message && (
        <p role="status" className="notice info">
          {message}
        </p>
      )}
    </>
  );
}
export function ShareButton({ title }: { title: string }) {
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
              setMessage("Link copied.");
            }
          } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError"))
              setMessage("Copy the link from your address bar to share.");
          }
        }}
      >
        Share this table ↗
      </button>
      <span role="status">{message}</span>
    </>
  );
}
