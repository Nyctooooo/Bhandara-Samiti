"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as MapInstance, Marker as MarkerInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
export type Point = { latitude: number; longitude: number };
export function DestinationMap({ point, onChange }: { point: Point; onChange?: (point: Point) => void }) {
  const container = useRef<HTMLDivElement>(null), map = useRef<MapInstance>(null), marker = useRef<MarkerInstance>(null);
  const callback = useRef(onChange), initial = useRef(point);
  const [error, setError] = useState("");
  useEffect(() => { callback.current = onChange; }, [onChange]);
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
    {!process.env.NEXT_PUBLIC_MAP_STYLE_URL && <p className="notice">Street maps and address search are not configured. Use your location to place the pin, enter the address, or use the optional exact-position controls. The background is not a street map.</p>}
    {error && <p role="status">{error}</p>}
    {onChange && <><p>Drag the pin or tap the serving point. You can submit from another location.</p><details><summary>Optional exact-position controls</summary><div className="field-grid">
      <label className="field">Destination latitude<input type="number" min={-90} max={90} step="any" value={point.latitude} onChange={(e) => { if(e.target.value !== "" && e.target.validity.valid) onChange({ ...point, latitude: Number(e.target.value) }); }} /></label>
      <label className="field">Destination longitude<input type="number" min={-180} max={180} step="any" value={point.longitude} onChange={(e) => { if(e.target.value !== "" && e.target.validity.valid) onChange({ ...point, longitude: Number(e.target.value) }); }} /></label>
    </div></details></>}
  </div>;
}
export function requestPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Location is unavailable. Enter your address and adjust the pin.")); return; }
    navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error("Location was unavailable or declined. You can still enter an address and adjust the pin.")), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}
export function DestinationPicker({ initial }: { initial?: Point }) {
  const [point, setPoint] = useState<Point>(initial || { latitude: 28.6139, longitude: 77.209 });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return <div className="stack">
    <button type="button" className="btn outline" disabled={busy} onClick={async () => { setBusy(true); try { const p = await requestPosition(); setPoint({ latitude: p.coords.latitude, longitude: p.coords.longitude }); setMessage(p.coords.accuracy > 100 ? "Location accuracy is low. Move to an open area or adjust the Bhandara pin manually." : "Pin placed. Check that it marks the serving point."); } catch(e) { setMessage((e as Error).message); } finally { setBusy(false); } }}>{busy ? "Locating…" : "Use my current location"}</button>
    <p role="status">{message}</p><DestinationMap point={point} onChange={setPoint} />
    <input type="hidden" name="latitude" value={point.latitude} /><input type="hidden" name="longitude" value={point.longitude} />
    <label className="checkbox-row"><input type="checkbox" required />I confirm the pin marks the Bhandara destination.</label>
  </div>;
}
