"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Map as MapInstance, Marker as MarkerInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MealArea } from "@/lib/meal-areas";

/**
 * Neighbourhood discovery map. Markers are locality centres with a count of
 * meals serving that area — never venue coordinates, which are unverified. The
 * legend repeats every marker as a real link, so the canvas is decorative for
 * keyboard and screen-reader users.
 */
export function AreaMap({
  areas,
  active,
}: {
  areas: MealArea[];
  active?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const markers = useRef<MarkerInstance[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const activeArea = (active ?? "").trim().toLowerCase();

  useEffect(() => {
    let disposed = false;
    void import("maplibre-gl")
      .then((lib) => {
        if (disposed || !container.current) return;
        try {
          lib.setWorkerUrl("/vendor/maplibre-worker.js");
          const style = process.env.NEXT_PUBLIC_MAP_STYLE_URL;
          const instance = new lib.Map({
            container: container.current,
            style: style || {
              version: 8,
              sources: {},
              layers: [
                {
                  id: "background",
                  type: "background",
                  paint: { "background-color": "#e5e1d6" },
                },
              ],
            },
            center: [77.21, 28.63],
            zoom: 9.4,
          });
          map.current = instance;
          instance.addControl(new lib.NavigationControl());
          instance.on("load", () => {
            if (!disposed) setReady(true);
          });
          instance.on("error", () => {
            if (!disposed)
              setError(
                "Map tiles are unavailable. The neighbourhood list below remains usable.",
              );
          });
        } catch {
          setError(
            "The interactive map is unavailable. Use the neighbourhood list below.",
          );
        }
      })
      .catch(() => {
        if (!disposed)
          setError(
            "The interactive map is unavailable. Use the neighbourhood list below.",
          );
      });
    return () => {
      disposed = true;
      markers.current.forEach((marker) => marker.remove());
      markers.current = [];
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    let running = true;
    void import("maplibre-gl").then((lib) => {
      const instance = map.current;
      if (!running || !instance) return;
      markers.current.forEach((marker) => marker.remove());
      markers.current = areas.map((area) => {
        const pin = document.createElement("span");
        const current = area.locality.toLowerCase() === activeArea;
        pin.className = `area-pin${current ? " active" : ""}`;
        pin.textContent = String(area.count);
        pin.setAttribute("aria-hidden", "true");
        pin.title = `${area.locality}: ${area.count} meal${area.count === 1 ? "" : "s"} in this neighbourhood`;
        return new lib.Marker({ element: pin, anchor: "center" })
          .setLngLat([area.longitude, area.latitude])
          .addTo(instance);
      });
      if (areas.length) {
        const bounds = new lib.LngLatBounds();
        areas.forEach((area) => bounds.extend([area.longitude, area.latitude]));
        instance.fitBounds(bounds, { padding: 60, maxZoom: 11.5, duration: 0 });
      }
    });
    return () => {
      running = false;
    };
  }, [areas, activeArea, ready]);

  return (
    <div className="stack-sm">
      <div
        ref={container}
        className="area-map"
        role="region"
        aria-label="Map of Delhi meal neighbourhoods"
      />
      <ul className="area-map-legend">
        {areas.map((area) => (
          <li key={area.locality}>
            <Link
              href={`/map?q=${encodeURIComponent(area.locality)}`}
              aria-current={
                area.locality.toLowerCase() === activeArea ? "page" : undefined
              }
            >
              {area.locality} · {area.count} meal{area.count === 1 ? "" : "s"}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/map" aria-current={!activeArea ? "page" : undefined}>
            All Delhi
          </Link>
        </li>
      </ul>
      {!process.env.NEXT_PUBLIC_MAP_STYLE_URL && (
        <p className="notice info">
          Street tiles are not configured; area markers remain usable on a plain
          background.
        </p>
      )}
      {error && (
        <p role="status" className="notice info">
          {error}
        </p>
      )}
    </div>
  );
}
