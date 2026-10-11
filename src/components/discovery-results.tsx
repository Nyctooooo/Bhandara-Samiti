"use client";
import { useEffect, useMemo, useState } from "react";
import { sortByDistance, type Listing } from "@/lib/domain";
import { ListingCard } from "./listing-card";
import { useVisitorLocation } from "./visitor-location";

export function DiscoveryResults({ items, checkedAt, compact = false }: { items: Listing[]; checkedAt: string; compact?: boolean }) {
  const { point } = useVisitorLocation();
  const [tick, setTick] = useState<Date | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setTick(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const ordered = useMemo(() => point ? sortByDistance(items, point) : items, [items, point]);
  const now = tick && tick.getTime() > Date.parse(checkedAt) ? tick : new Date(checkedAt);
  return <div id="meal-results" className="grid" role="region" aria-label="Meal results" tabIndex={-1}>
    {(compact ? ordered.slice(0, 3) : ordered).map((item) =>
      <ListingCard key={item.id} item={item} point={point} now={now} />)}
  </div>;
}
