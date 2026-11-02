"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { translate, type Locale } from "@/lib/messages";
import { PublicNavLink } from "./public-nav-link";

/**
 * Mobile menu that closes when a link is followed, on Escape, and on an outside
 * click. The <details> element stays uncontrolled so the native toggle and
 * keyboard behaviour are preserved.
 */
export function MobileNav({
  links,
  locale = "en",
}: {
  links: readonly (readonly [string, string])[];
  locale?: Locale;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const close = () => ref.current?.removeAttribute("open");

  useEffect(() => {
    close();
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <details
      className="mobile-nav"
      ref={ref}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="btn outline">{translate(locale, "Menu")}</summary>
      <nav className="mobile-menu" aria-label={translate(locale, "Mobile navigation")}>
        {links.map(([url, label]) => (
          <PublicNavLink href={url} key={url} onClick={close}>
            {translate(locale, label)}
          </PublicNavLink>
        ))}
      </nav>
    </details>
  );
}
