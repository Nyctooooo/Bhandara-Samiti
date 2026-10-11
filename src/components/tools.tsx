"use client";
import { useState } from "react";
import { UseLocationButton } from "./visitor-location";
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
  return <UseLocationButton revealResultsOnSuccess />;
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
