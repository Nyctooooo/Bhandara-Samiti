"use client";
import { useEffect, useState } from "react";
import type { Listing } from "@/lib/domain";
import type { Locale } from "@/lib/messages";
import { Status } from "./listing-card";

export function LiveStatus({ item, locale = "en" }: { item: Listing; locale?: Locale }) {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  return <Status item={item} now={now} locale={locale} />;
}
