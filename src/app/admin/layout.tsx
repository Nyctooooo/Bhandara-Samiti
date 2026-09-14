import "./admin.css";
import "./admin-theme.css";
export const metadata = {
  title: "Nycto’s command center",
  robots: { index: false, follow: false },
};
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
