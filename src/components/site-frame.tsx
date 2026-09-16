"use client";
import { usePathname } from "next/navigation";
// Presentation only: authorization stays in server guards, API handlers and RLS.
export function SiteFrame({
  children,
  header,
  footer,
}: {
  children: React.ReactNode;
  header: React.ReactNode;
  footer: React.ReactNode;
}) {
  const path = usePathname();
  const admin = path === "/samiti-hq" || path.startsWith("/samiti-hq/");
  return (
    <div className={admin ? "admin-root" : "shell"}>
      {!admin && header}
      <main id="main">{children}</main>
      {!admin && footer}
    </div>
  );
}
