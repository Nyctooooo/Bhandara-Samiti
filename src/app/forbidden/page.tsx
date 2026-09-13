import Link from "next/link";
export const metadata = {
  title: "Access restricted",
  robots: { index: false, follow: false },
};
export default function Forbidden() {
  return (
    <div className="section stack">
      <span className="eyebrow">403 / PRIVATE WORKSPACE</span>
      <h1>
        THIS SPACE
        <br />
        NEEDS ACCESS.
      </h1>
      <p>Your current account doesn’t have permission to open this page.</p>
      <Link href="/contributor" className="btn">
        Go to my workspace →
      </Link>
    </div>
  );
}
