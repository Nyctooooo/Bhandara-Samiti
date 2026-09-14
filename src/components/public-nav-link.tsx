"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PublicNavLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const path = usePathname();
  const current =
    path === href || (href === "/bhandaras" && path.startsWith("/bhandaras/"));
  return (
    <Link
      href={href}
      className={className}
      aria-current={current ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
