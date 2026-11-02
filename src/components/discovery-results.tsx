"use client";
import { useEffect, useState } from "react";
import type { Listing } from "@/lib/domain";
import type { Locale } from "@/lib/messages";
import { ListingCard } from "./listing-card";

export function DiscoveryResults({
  items,
  checkedAt,
  locale = "en",
  compact = false,
}: {
  items: Listing[];
  checkedAt: string;
  locale?: Locale;
  compact?: boolean;
}) {
  const [tick, setTick] = useState<Date | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setTick(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const now = tick && tick.getTime() > Date.parse(checkedAt) ? tick : new Date(checkedAt);
  return <div id="meal-results" className="grid" role="region" aria-label="Meal results" tabIndex={-1}>
    {(compact ? items.slice(0, 3) : items).map((item) =>
      <ListingCard key={item.id} item={item} now={now} locale={locale} />)}
  </div>;
}
