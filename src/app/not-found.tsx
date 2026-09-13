import Link from "next/link";
export default function NotFound() {
  return (
    <div className="section stack">
      <span className="eyebrow">404 / THIS TABLE HAS MOVED</span>
      <h1>
        LET’S FIND
        <br />
        ANOTHER TABLE.
      </h1>
      <p>This page may have moved, or the listing is no longer public.</p>
      <Link className="btn" href="/bhandaras">
        Find nearby food →
      </Link>
    </div>
  );
}
