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
          Home
        </Link>
        <Link className="btn" href="/contributor/new">
          Add Bhandara
        </Link>
        <Link className="btn outline" href="/contributor#submissions">
          My submissions
        </Link>
        <Link className="btn outline" href="/guidelines">
          Help
        </Link>
        <Logout />
      </nav>
      {children}

    </div>
  );
}
