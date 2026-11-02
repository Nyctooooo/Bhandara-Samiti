"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { translate, type Locale } from "@/lib/messages";

const KEY = "bhandara:lastListUrl";

/** Remembers the current filtered list URL so a detail page can return to it. */
export function RememberListUrl() {
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, `${location.pathname}${location.search}`);
    } catch {
      /* private mode: the plain list fallback still works */
    }
  }, []);
  return null;
}

export function BackToListings({ locale = "en" }: { locale?: Locale }) {
  const router = useRouter();
  return (
    <Link
      className="text-link"
      href="/bhandaras"
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey)
          return;
        try {
          const saved = sessionStorage.getItem(KEY);
          // Only intercept a filtered list; the plain href covers everything else.
          if (saved && saved.startsWith("/bhandaras?")) {
            event.preventDefault();
            router.push(saved);
          }
        } catch {
          /* storage blocked: follow the plain link */
        }
      }}
    >
      ← {translate(locale, "Back to meal listings")}
    </Link>
  );
}
