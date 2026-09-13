import Link from "next/link";
import { requireAdmin } from "@/lib/server/guards";
import { Logout } from "@/components/auth";
export const metadata = {
  title: "Private admin",
  robots: { index: false, follow: false },
};
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <div className="section stack">
      <nav className="workspace-nav" aria-label="Admin navigation">
        {[
          ["", "Overview"],
          ["bhandaras", "Listings"],
          ["contributors", "Contributors"],
          ["reports", "Reports"],
          ["messages", "Messages"],
          ["audit", "Audit log"],
          ["settings", "Settings"],
        ].map(([path, label]) => (
          <Link className="btn outline" href={`/admin/${path}`} key={path}>
            {label}
          </Link>
        ))}
      </nav>
      {children}
      <div>
        <Logout />
      </div>
    </div>
  );
}
