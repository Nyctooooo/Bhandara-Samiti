"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Map as MapInstance, Marker as MarkerInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { campusReferencePoint, hasValidCoordinates, sortByDistance, type Filters, type Listing } from "@/lib/domain";
import { clusterMapLocations, type MapCluster } from "@/lib/map-clusters";
import { useVisitorLocation } from "./visitor-location";

export function DiscoveryMap({ items, campus }: { items: Listing[]; campus?: Filters["campus"] }) {
  const { point } = useVisitorLocation();
  const campusPoint = campusReferencePoint(campus);
  const visitorPoint = campusPoint ? null : point;
  const sortingPoint = campusPoint ?? point;
  const locations = useMemo(() => (sortingPoint ? sortByDistance(items, sortingPoint) : items).filter(hasValidCoordinates), [items, sortingPoint]);
  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const markers = useRef<MarkerInstance[]>([]);
  const fittedScope = useRef("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [clusters, setClusters] = useState<MapCluster<Listing>[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = useMemo(() => locations.filter((item) => selectedIds.includes(item.id))
    .sort((a, b) => a.title.localeCompare(b.title)), [locations, selectedIds]);

  useEffect(() => { if (selected.length) panel.current?.focus(); }, [selectedIds, selected.length]);

  useEffect(() => {
    let disposed = false;
    void import("maplibre-gl").then((lib) => {
      if (disposed || !container.current) return;
      try {
        lib.setWorkerUrl("/vendor/maplibre-worker.js");
        const style = process.env.NEXT_PUBLIC_MAP_STYLE_URL;
        const instance = new lib.Map({
          container: container.current,
          style: style || { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5e1d6" } }] },
          center: [77.209, 28.614], zoom: 9,
        });
        map.current = instance;
        instance.addControl(new lib.NavigationControl());
        instance.on("load", () => { if (!disposed) setReady(true); });
        instance.on("error", () => { if (!disposed) setError("Map tiles are unavailable. The listing cards below remain usable."); });
      } catch {
        setError("The interactive map is unavailable. Use the listing cards below.");
      }
    }).catch(() => { if (!disposed) setError("The interactive map is unavailable. Use the listing cards below."); });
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
    let active = true;
    let removeListener: (() => void) | undefined;
    void import("maplibre-gl").then((lib) => {
      const instance = map.current;
      if (!active || !instance) return;
      const renderMarkers = () => {
        if (!active) return;
        markers.current.forEach((marker) => marker.remove());
        const groups = clusterMapLocations(locations, (longitude, latitude) =>
          instance.project([longitude, latitude]));
        setClusters(groups);
        markers.current = groups.map((group) => {
          const pin = document.createElement("button");
          pin.type = "button";
          pin.className = "discovery-pin";
          pin.textContent = String(group.items.length);
          pin.setAttribute("aria-label", `Show ${group.items.length} meal${group.items.length === 1 ? "" : "s"} in this map group`);
          pin.addEventListener("click", () => setSelectedIds(group.items.map((item) => item.id)));
          return new lib.Marker({ element: pin, anchor: "bottom" })
            .setLngLat([group.longitude, group.latitude]).addTo(instance);
        });
        if (visitorPoint) {
          const you = document.createElement("span");
          you.className = "visitor-pin";
          you.textContent = "YOU";
          you.setAttribute("aria-label", "Your location");
          markers.current.push(new lib.Marker({ element: you }).setLngLat([visitorPoint.longitude, visitorPoint.latitude]).addTo(instance));
        }
      };
      instance.on("moveend", renderMarkers);
      removeListener = () => instance.off("moveend", renderMarkers);
      renderMarkers();
      const scope = `${locations.map((item) => item.id).sort().join(",")}|${visitorPoint?.latitude ?? ""},${visitorPoint?.longitude ?? ""}`;
      if (scope !== fittedScope.current) {
        fittedScope.current = scope;
        const bounds = new lib.LngLatBounds();
        locations.forEach((item) => bounds.extend([item.longitude, item.latitude]));
        if (visitorPoint) bounds.extend([visitorPoint.longitude, visitorPoint.latitude]);
        if (!bounds.isEmpty()) instance.fitBounds(bounds, { padding: 60, maxZoom: 13, duration: 0 });
      }
    });
    return () => { active = false; removeListener?.(); };
  }, [locations, visitorPoint, ready]);

  return <div className="stack-sm">
    <div ref={container} className="discovery-map" role="region" aria-label={`Map of ${locations.length} meal locations`} />
    <p className="muted">{locations.length} mapped meal{locations.length === 1 ? "" : "s"} in {clusters.length} visible map group{clusters.length === 1 ? "" : "s"}. Select a numbered group to see every listing.</p>
    <details className="map-group-index">
      <summary>Browse map groups and shared pins</summary>
      <div className="map-group-buttons">
        {clusters.map((group, index) => <button type="button" key={`${group.latitude},${group.longitude}`}
          onClick={() => setSelectedIds(group.items.map((item) => item.id))}>
          Group {index + 1} · {group.items.length} meal{group.items.length === 1 ? "" : "s"}
        </button>)}
      </div>
    </details>
    {selected.length > 0 && <div ref={panel} tabIndex={-1} className="map-group-panel stack-sm" aria-live="polite">
      <div className="row"><h2>{selected.length} meal{selected.length === 1 ? "" : "s"} in this map group</h2>
        <button type="button" className="btn outline" onClick={() => setSelectedIds([])}>Close</button></div>
      <p>Map pins may be approximate. Check each address and listing before travelling.</p>
      <ul>{selected.map((item) => <li key={item.id}>
        <Link href={`/bhandaras/${item.slug}`}>{item.title}</Link>
        <span>{item.venue} · {item.locality}</span>
      </li>)}</ul>
    </div>}
    {!process.env.NEXT_PUBLIC_MAP_STYLE_URL && <p className="notice info">Street tiles are not configured; grouped pins remain usable on the plain background.</p>}
    {error && <p role="status" className="notice info">{error}</p>}
  </div>;
}
