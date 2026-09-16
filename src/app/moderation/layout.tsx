import "./moderation.css";
export const metadata = { title: "Moderation desk", robots: { index: false, follow: false } };
export default function Layout({children}:{children:React.ReactNode}) { return <div className="moderation-desk">{children}</div>; }
