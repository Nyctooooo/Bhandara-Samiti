"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export type VisitorPoint = { latitude: number; longitude: number };
type LocationState = {
  point: VisitorPoint | null;
  busy: boolean;
  message: string;
  request: (onSuccess?: () => void) => void;
};
const LocationContext = createContext<LocationState | null>(null);

export function VisitorLocationProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const discoveryPage = pathname === "/" || pathname === "/bhandaras" ||
    pathname === "/search" || pathname === "/regular-places" || pathname === "/map";
  const [point, setPoint] = useState<VisitorPoint | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const inFlight = useRef(false);
  const autoAttempted = useRef(false);
  const request = useCallback((onSuccess?: () => void) => {
    if (inFlight.current) return;
    autoAttempted.current = true;
    if (!navigator.geolocation) {
      setPoint(null);
      setMessage("Location is unavailable. All Delhi meals are still shown.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        inFlight.current = false;
        setBusy(false);
        setPoint({ latitude: coords.latitude, longitude: coords.longitude });
        setMessage("Showing nearest meals first. Your location stays in this browser tab.");
        onSuccess?.();
      },
      () => {
        inFlight.current = false;
        setBusy(false);
        setPoint(null);
        setMessage("Location unavailable or declined. All Delhi meals are still shown; you can try again.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);
  useEffect(() => {
    if (!discoveryPage || point || autoAttempted.current) return;
    if (!navigator.permissions?.query) return;
    let active = true;
    void navigator.permissions.query({ name: "geolocation" }).then((permission) => {
      if (active && permission.state === "granted") request();
    }).catch(() => {});
    return () => { active = false; };
  }, [discoveryPage, point, request]);
  return <LocationContext.Provider value={{ point, busy, message, request }}>{children}</LocationContext.Provider>;
}

export function useVisitorLocation() {
  const context = useContext(LocationContext);
  if (!context) throw new Error("Visitor location provider is missing.");
  return context;
}

export function UseLocationButton({ revealResultsOnSuccess = false }: { revealResultsOnSuccess?: boolean } = {}) {
  const { point, busy, message, request } = useVisitorLocation();
  return <span className="location-action">
    <button type="button" className="btn" onClick={() => request(revealResultsOnSuccess ? () => {
      const results = document.getElementById("meal-results") ?? document.getElementById("find-food");
      results?.focus({ preventScroll: true });
      results?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      });
    } : undefined)} disabled={busy}>
      {busy ? "Finding your location…" : point ? "Refresh my location" : "Use my location →"}
    </button>
    {message && <span className="location-message" role="status">{message}</span>}
  </span>;
}
