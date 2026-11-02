"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Map as MapInstance, Marker as MarkerInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MealArea } from "@/lib/meal-areas";
import { translate, type Locale } from "@/lib/messages";

const LIVE = new Set(["Scheduled now", "Confirmed now"]);

function sizeClass(count: number) {
  return count >= 4 ? "lg" : count >= 2 ? "md" : "sm";
}

/**
 * Neighbourhood discovery map. Markers are locality centres with a count of
 * meals serving that area — never venue coordinates, which are unverified. The
 * legend repeats every marker as a real link, so the canvas is decorative for
 * keyboard and screen-reader users.
 */
export function AreaMap({
  areas,
  active,
  locale = "en",
}: {
  areas: MealArea[];
  active?: string;
  locale?: Locale;
}) {
  const t = (text: string, vars?: Record<string, string | number>) =>
    translate(locale, text, vars);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const markers = useRef<MarkerInstance[]>([]);
  const fitted = useRef(false);
  const focusedArea = useRef("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const activeArea = (active ?? "").trim().toLowerCase();
  const selectedArea =
    areas.find((area) => area.locality === selected) ?? null;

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
            attributionControl: { compact: true },
          });
          map.current = instance;
          instance.addControl(new lib.NavigationControl(), "top-right");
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
      const placed = areas.map((area) => {
        const current =
          area.locality.toLowerCase() === activeArea ||
          area.locality === selected;
        const pin = document.createElement("span");
        pin.className =
          `area-pin ${sizeClass(area.count)}${area.live ? " live" : ""}` +
          (current ? " active" : "");
        pin.textContent = String(area.count);
        pin.setAttribute("aria-hidden", "true");
        pin.style.cursor = "pointer";
        pin.title = `${area.locality}: ${area.count} meal${area.count === 1 ? "" : "s"}${area.live ? `, ${area.live} serving now` : ""}`;
        pin.addEventListener("click", () => setSelected(area.locality));
        return {
          area,
          marker: new lib.Marker({ element: pin, anchor: "center" })
            .setLngLat([area.longitude, area.latitude])
            .addTo(instance),
        };
      });
      markers.current = placed.map((entry) => entry.marker);

      // Neighbourhood centres sit close together in central Delhi, so nearby
      // pins are fanned out on a golden-angle spiral until they stop covering
      // each other. Offsets are recomputed whenever the map moves.
      const spread = () => {
        if (!running) return;
        const taken: Array<{ x: number; y: number }> = [];
        for (const { area, marker } of placed) {
          const point = instance.project([area.longitude, area.latitude]);
          let dx = 0;
          let dy = 0;
          for (let attempt = 0; attempt < 30; attempt += 1) {
            const clash = taken.some(
              (other) =>
                Math.hypot(other.x - (point.x + dx), other.y - (point.y + dy)) <
                40,
            );
            if (!clash) break;
            const angle = attempt * 2.399963;
            const radius = 22 + 8 * Math.floor(attempt / 6);
            dx = Math.cos(angle) * radius;
            dy = Math.sin(angle) * radius * 0.75;
          }
          marker.setOffset([dx, dy]);
          taken.push({ x: point.x + dx, y: point.y + dy });
        }
      };
      spread();
      instance.on("moveend", spread);

      const focus = activeArea || selected?.toLowerCase() || "";
      if (focus && focus !== focusedArea.current) {
        const area = areas.find(
          (candidate) => candidate.locality.toLowerCase() === focus,
        );
        if (area) {
          focusedArea.current = focus;
          instance.jumpTo({
            center: [area.longitude, area.latitude],
            zoom: Math.max(instance.getZoom(), 12),
          });
        }
      } else if (!fitted.current && areas.length) {
        fitted.current = true;
        const bounds = new lib.LngLatBounds();
        areas.forEach((area) => bounds.extend([area.longitude, area.latitude]));
        instance.fitBounds(bounds, { padding: 60, maxZoom: 11.5, duration: 0 });
      }

      return () => instance.off("moveend", spread);
    });
    return () => {
      running = false;
    };
  }, [areas, activeArea, selected, ready]);

  return (
    <div className="stack-sm">
      <div
        ref={container}
        className="area-map"
        role="region"
        aria-label="Map of Delhi meal neighbourhoods"
      />
      <p className="muted text-sm">
        {t("Marker size is the number of meals serving that neighbourhood. A lime ring means at least one is serving right now.")}
      </p>
      <ul className="area-map-legend">
        {areas.map((area) => (
          <li key={area.locality}>
            <Link
              href={`/map?q=${encodeURIComponent(area.locality)}`}
              aria-current={
                area.locality.toLowerCase() === activeArea ||
                area.locality === selected
                  ? "page"
                  : undefined
              }
            >
              {area.locality}
              <span className="area-count">{area.count}</span>
              {area.live > 0 && (
                <span className="area-live">{area.live} now</span>
              )}
            </Link>
          </li>
        ))}
        <li>
          <Link
            href="/map"
            aria-current={!activeArea && !selected ? "page" : undefined}
          >
            {t("All Delhi")}
          </Link>
        </li>
      </ul>
      {selectedArea && (
        <div className="area-map-panel" aria-live="polite">
          <div className="row">
            <h3>{selectedArea.locality}</h3>
            <button
              type="button"
              className="btn outline"
              onClick={() => setSelected(null)}
            >
              {t("Close")}
            </button>
          </div>
          <p className="muted text-sm">
            {t("Meals listed in this neighbourhood. Check the written address before travelling.")}
          </p>
          <ul>
            {selectedArea.meals.map((meal) => (
              <li key={meal.slug}>
                <Link href={`/bhandaras/${meal.slug}`}>{meal.title}</Link>
                <span className={LIVE.has(meal.status) ? "meal-live" : "meal-status"}>
                  {translate(locale, meal.status)}
                </span>
              </li>
            ))}
          </ul>
          <Link
            className="text-link"
            href={`/map?q=${encodeURIComponent(selectedArea.locality)}`}
          >
            {t("Filter the list to {area} →", { area: selectedArea.locality })}
          </Link>
        </div>
      )}
      {!process.env.NEXT_PUBLIC_MAP_STYLE_URL && (
        <p className="notice info">
          {t("Street tiles are not configured; area markers remain usable on a plain background.")}
        </p>
      )}
      {error && (
        <p role="status" className="notice info">
          {t(error)}
        </p>
      )}
    </div>
  );
}
