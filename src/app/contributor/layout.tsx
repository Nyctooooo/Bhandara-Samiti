import Link from "next/link";
import { requireMember } from "@/lib/server/guards";
import { Logout } from "@/components/auth";
export const metadata = {
  title: "Contributor workspace",
  robots: { index: false, follow: false },
};
export default async function ContributorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireMember();
  return (
    <div className="section stack">
      <nav className="workspace-nav" aria-label="Contributor navigation">
        <Link className="btn outline" href="/contributor">
          My listings
        </Link>
        <Link className="btn outline" href="/contributor/new">
          Add bhandara
        </Link>
        <Link className="btn outline" href="/contributor/profile">
          My profile
        </Link>
        <Link className="btn outline" href="/alerts">
          My alerts
        </Link>
      </nav>
      {children}
      <div>
        <Logout />
      </div>
    </div>
  );
}
