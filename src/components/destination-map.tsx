"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as MapInstance, Marker as MarkerInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { distanceKm } from "@/lib/domain";
import { directionsUrl } from "@/lib/evidence";
import { translator, type Locale } from "@/lib/messages";
export type Point = { latitude: number; longitude: number };
export function DestinationMap({ point, onChange }: { point: Point; onChange?: (point: Point) => void }) {
  const container = useRef<HTMLDivElement>(null), map = useRef<MapInstance>(null), marker = useRef<MarkerInstance>(null);
  const callback = useRef(onChange), initial = useRef(point);
  const [error, setError] = useState("");
  useEffect(() => { callback.current = onChange; initial.current = point; }, [onChange, point]);
  useEffect(() => {
    let disposed = false;
    void import("maplibre-gl").then((lib) => {
      if (disposed || !container.current) return;
      try {
        lib.setWorkerUrl("/vendor/maplibre-worker.js");
        const style = process.env.NEXT_PUBLIC_MAP_STYLE_URL;
        const instance = new lib.Map({ container: container.current, style: style || { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#d7ded8" } }] }, center: [initial.current.longitude, initial.current.latitude], zoom: 14 });
        map.current = instance;
        instance.addControl(new lib.NavigationControl());
        marker.current = new lib.Marker({ draggable: !!callback.current, color: "#284be8" }).setLngLat([initial.current.longitude, initial.current.latitude]).addTo(instance);
        marker.current.on("dragend", () => { const p = marker.current!.getLngLat(); callback.current?.({ latitude: p.lat, longitude: p.lng }); });
        instance.on("click", (e) => { if (callback.current) callback.current({ latitude: e.lngLat.lat, longitude: e.lngLat.lng }); });
        instance.on("error", () => setError("Map tiles are unavailable. Use the address and destination controls below."));
      } catch { setError("Interactive map unavailable on this device. Use the destination controls below."); }
    }).catch(() => setError("Map could not load. Use the destination controls below."));
    return () => { disposed = true; map.current?.remove(); map.current = null; };
  }, []);
  useEffect(() => { marker.current?.setLngLat([point.longitude, point.latitude]); map.current?.jumpTo({ center: [point.longitude, point.latitude] }); }, [point]);
  return <div className="stack-sm">
    <div ref={container} aria-label="Bhandara destination map" style={{ height: 320, width: "100%", border: "1px solid #747b82" }} />
    {!process.env.NEXT_PUBLIC_MAP_STYLE_URL && <p className="notice">Street maps and address search are not configured. Use your location to place the pin, enter the address, or use the map pin. The background is not a street map.</p>}
    {error && <p role="status">{error}</p>}
    {onChange && <><p>Drag the pin or tap the serving point. You can submit from another location.</p><button type="button" className="btn outline" onClick={() => { const center = map.current?.getCenter(); if (center) onChange({ latitude: center.lat, longitude: center.lng }); }}>Use map centre as serving point</button><p className="muted">Keyboard: focus the map, use arrow keys to pan, then choose its centre.</p></>}
  </div>;
}
export function requestPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Location is unavailable. Enter your address and adjust the pin.")); return; }
    navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error("Location was unavailable or declined. You can still enter an address and adjust the pin.")), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}
export function DestinationPicker({ initial, locale = "en" }: { initial?: Point; locale?: Locale }) {
  const t = translator(locale);
  const [point, setPoint] = useState<Point>(initial || { latitude: 28.6139, longitude: 77.209 });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(!!initial), [confirmed, setConfirmed] = useState(!!initial);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Array<{ label: string; latitude: number; longitude: number }>>([]);
  const [searching, setSearching] = useState(false);
  // Placing the pin is the confirmation, so the checkbox starts ticked and never
  // silently blocks the next step.
  const choose = (point: Point) => { setPoint(point); setSelected(true); setConfirmed(true); };

  async function searchLocation() {
    const text = query.trim();
    if (!text) {
      setMessage("Type an address or landmark to search.");
      setSearchResults([]);
      return;
    }
    setSearching(true);
    setMessage("");
    try {
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(text)}`);
      const data = await response.json() as { error?: string; results?: Array<{ label: string; latitude: number; longitude: number }> };
      if (!response.ok) {
        throw new Error(data.error ?? "Location search is currently unavailable.");
      }
      const results = data.results ?? [];
      if (!results.length) {
        setSearchResults([]);
        setMessage("No matching venue or address was found. Try another nearby landmark or exact address.");
        return;
      }
      setSearchResults(results);
      setMessage(`Found ${results.length} matching result${results.length === 1 ? "" : "s"}. Choose one to place the pin.`);
    } catch (error) {
      setSearchResults([]);
      setMessage(error instanceof Error ? error.message : "Location search failed.");
    } finally {
      setSearching(false);
    }
  }

  return <div className="stack">
    <button type="button" className="btn" disabled={busy} onClick={async () => { setBusy(true); try { const p = await requestPosition(); choose({ latitude: p.coords.latitude, longitude: p.coords.longitude }); setMessage(p.coords.accuracy > 100 ? t("Location accuracy is low. Move to an open area or adjust the Bhandara pin manually.") : t("Pin placed. Check that it marks the serving point.")); } catch(e) { setMessage((e as Error).message); } finally { setBusy(false); } }}>{busy ? t("Locating…") : t("Use my current location")}</button>
    <div className="stack-sm">
      <label htmlFor="location-search">{t("Search address or landmark")}</label>
      <div className="row" style={{ gap: 8 }}>
        <input id="location-search" type="text" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Hanuman Mandir, Connaught Place" style={{ flex: 1 }} />
        <button type="button" className="btn outline" disabled={searching} onClick={searchLocation}>{searching ? t("Searching…") : t("Search")}</button>
      </div>
      {searchResults.length > 0 && (
        <ul className="stack-sm" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {searchResults.map((result) => (
            <li key={`${result.label}-${result.latitude}-${result.longitude}`}>
              <button type="button" className="btn outline" onClick={() => { choose({ latitude: result.latitude, longitude: result.longitude }); setQuery(result.label); setSearchResults([]); setMessage(`Pin placed at ${result.label}.`); }}>
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
    <p role="status">{message}</p>
    <p className="muted text-sm">
      {selected
        ? t("Pin set at {lat}, {lng}. Drag it on the map to correct the exact door.", { lat: point.latitude.toFixed(5), lng: point.longitude.toFixed(5) })
        : t("Set the serving point with your location, an address search, or the map.")}
    </p>
    <DestinationMap point={point} onChange={choose} />
    <input type="hidden" name="latitude" value={selected ? point.latitude : ""} /><input type="hidden" name="longitude" value={selected ? point.longitude : ""} />
    <label className="checkbox-row"><input type="checkbox" required checked={confirmed} disabled={!selected} onChange={(e) => setConfirmed(e.target.checked)} />{t("I confirm the pin marks the Bhandara destination.")}</label>
  </div>;
}

export function TrackDestination({ point }: { point: Point }) {
  const [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  return <section id="track" className="stack" aria-label="Track Bhandara">
    <h3>Track Bhandara</h3><DestinationMap point={point} />
    <a className="btn" href={directionsUrl(point.latitude, point.longitude)} target="_blank" rel="noopener noreferrer">Get directions ↗</a>
    <button className="btn outline" disabled={busy} onClick={async () => { setBusy(true); try { const p = await requestPosition(); setMessage(`About ${distanceKm(p.coords.latitude,p.coords.longitude,point.latitude,point.longitude).toFixed(1)} km away in a straight line.${p.coords.accuracy>100 ? " Your location accuracy is low." : ""}`); } catch { setMessage("Location unavailable or declined. You can still use the destination map and directions."); } finally { setBusy(false); } }}>Check distance from me</button>
    <p role="status">{message}</p><p className="muted">Your location is requested once and used only on this page. It is not saved.</p>
  </section>;
}
