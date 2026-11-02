"use client";
import { useEffect } from "react";
import { isStaleChunkError } from "@/lib/navigation";

const RELOAD_KEY = "bhandara:chunkReloadAt";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (!isStaleChunkError(error)) return;
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    } catch {
      /* storage blocked: still worth one reload */
    }
    // Reload at most once a minute, so a genuinely broken deploy cannot loop.
    if (Number.isFinite(last) && last > 0 && Date.now() - last < 60_000) return;
    try {
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
      /* storage blocked */
    }
    window.location.reload();
  }, [error]);

  return (
    <div className="section stack">
      <h1>A SMALL DETOUR.</h1>
      <p>
        Something went wrong loading this page. Your saved work is still there.
        If a newer version of the site was just deployed, reloading clears it.
      </p>
      <div className="row">
        <button className="btn" onClick={reset}>
          Try again →
        </button>
        <button
          className="btn outline"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </div>
    </div>
  );
}
