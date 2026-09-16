import { requireAdmin } from "@/lib/server/guards";
import { AdminShell } from "@/components/admin/navigation";
export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return <AdminShell>{children}</AdminShell>;
}
