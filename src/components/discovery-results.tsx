"use client";
import { useEffect, useMemo, useState } from "react";
import { campusReferencePoint, campuses, sortByDistance, type Filters, type Listing } from "@/lib/domain";
import { ListingCard } from "./listing-card";
import { useVisitorLocation } from "./visitor-location";

export function DiscoveryResults({ items, checkedAt, compact = false, campus }: { items: Listing[]; checkedAt: string; compact?: boolean; campus?: Filters["campus"] }) {
  const { point } = useVisitorLocation();
  const campusPoint = campusReferencePoint(campus);
  const sortingPoint = campusPoint ?? point;
  const [tick, setTick] = useState<Date | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setTick(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const ordered = useMemo(() => sortingPoint ? sortByDistance(items, sortingPoint) : items, [items, sortingPoint]);
  const now = tick && tick.getTime() > Date.parse(checkedAt) ? tick : new Date(checkedAt);
  return <div id="meal-results" className="grid" role="region" aria-label="Meal results" tabIndex={-1}>
    {(compact ? ordered.slice(0, 3) : ordered).map((item) =>
      <ListingCard key={item.id} item={item} point={sortingPoint} now={now}
        distanceFrom={campusPoint && campus ? campuses[campus] : undefined} />)}
  </div>;
}
