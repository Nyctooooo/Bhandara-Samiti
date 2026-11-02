"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

function PendingHint() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`link-pending${pending ? " is-pending" : ""}`}
    />
  );
}

export function PublicNavLink({
  href,
  children,
  className,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const path = usePathname();
  const current =
    path === href || (href === "/bhandaras" && path.startsWith("/bhandaras/"));
  return (
    <Link
      href={href}
      className={className}
      aria-current={current ? "page" : undefined}
      onClick={onClick}
    >
      {children}
      <PendingHint />
    </Link>
  );
}
