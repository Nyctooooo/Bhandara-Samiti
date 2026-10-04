"use client";
import { useEffect, useState } from "react";
import type { Listing } from "@/lib/domain";
import { Status } from "./listing-card";

export function LiveStatus({ item }: { item: Listing }) {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  return <Status item={item} now={now} />;
}
