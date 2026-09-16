"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Logout } from "@/components/auth";
export const adminNav = [
  ["", "Overview", "01"],
  ["contributors", "Contributors", "02"],
  ["bhandaras", "Bhandaras", "03"],
  ["reports", "Reports", "04"],
  ["messages", "Messages", "05"],
  ["notifications", "Notifications", "06"],
  ["audit", "Audit log", "07"],
  ["settings", "Settings", "08"],
  ["security", "Security", "09"],
  ["moderator-applications", "Moderator Applications", "10"],
] as const;
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => drawer.current?.close();
  const navigation = (
    <nav aria-label="Admin navigation" className="admin-nav">
      {adminNav.map(([path, label, number]) => {
        const href = path ? `/samiti-hq/${path}` : "/samiti-hq";
        const active = path
          ? pathname === href || pathname.startsWith(href + "/")
          : pathname === href;
        return (
          <Link
            key={label}
            href={href}
            onClick={close}
            aria-current={active ? "page" : undefined}
          >
            <span className="mono" aria-hidden="true">
              {number}
            </span>
            <span className="admin-nav-label-text">{label}</span>
            <span aria-hidden="true">↗</span>
          </Link>
        );
      })}
    </nav>
  );
  const brand = (
    <Link href="/samiti-hq" className="admin-brand" onClick={close}>
      <span>
        <strong>BHANDARA.</strong>
        <br />
        <small>SAMITI / ADMIN</small>
      </span>
    </Link>
  );
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        {brand}
        <p className="admin-nav-label mono">YOUR WORKSPACE</p>
        {navigation}
        <div className="admin-sidebar-foot">
          <span className="admin-badge">TOTP verified</span>
          <Logout admin />
          <Link className="text-link" href="/">
            ↗ View public site
          </Link>
        </div>
      </aside>
      <div className="admin-stage">
        <header className="admin-topbar">
          <button
            ref={trigger}
            className="admin-menu"
            aria-label="Open admin navigation"
            aria-haspopup="dialog"
            onClick={() => drawer.current?.showModal()}
          >
            ☰
          </button>
          <span className="mono">
            PRIVATE WORKSPACE <span className="admin-topbar-divider">/</span>{" "}
            <strong>COMMAND CENTER</strong>
          </span>
          <Link href="/samiti-hq/security" className="admin-profile">
            <span className="admin-avatar">N</span>
            <span>
              Nycto <small>Administrator</small>
            </span>
          </Link>
        </header>
        <div className="admin-content">{children}</div>
        <footer className="admin-footer mono">
          <span>GOOD FOOD. GOOD PEOPLE. GOOD GOVERNANCE.</span>
          <span>BHANDARA SAMITI © {new Date().getFullYear()}</span>
        </footer>
      </div>
      <dialog
        ref={drawer}
        className="admin-drawer"
        aria-labelledby="admin-menu-title"
        onClose={() => trigger.current?.focus()}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className="admin-drawer-inner">
          <div className="admin-drawer-heading">
            <h2 id="admin-menu-title">Your workspace</h2>
            <button
              className="admin-menu"
              aria-label="Close admin navigation"
              onClick={close}
            >
              ×
            </button>
          </div>
          {brand}
          {navigation}
          <Logout admin />
          <Link href="/" className="text-link" onClick={close}>
            View public site ↗
          </Link>
        </div>
      </dialog>
    </div>
  );
}
