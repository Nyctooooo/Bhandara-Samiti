"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function TemporalRefresh() {
  const router = useRouter();
  const lastRefresh = useRef(0);
  useEffect(() => {
    lastRefresh.current = Date.now();
    const refresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastRefresh.current < 45000) return;
      lastRefresh.current = Date.now();
      router.refresh();
    };
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return null;
}
