import Link from "next/link";
import { MotionControl } from "./tools";
const links = [
  ["/bhandaras", "Find food"],
  ["/regular-places", "Regular places"],
  ["/about", "About"],
  ["/alerts", "Alerts +"],
  ["/join", "Contribute →"],
] as const;
export function Header() {
  return (
    <header className="header">
      <Link className="brand" href="/" aria-label="Bhandara Samiti home">
        <strong>BHANDARA.</strong>
        <small>SAMITI / DELHI</small>
      </Link>
      <nav className="desktop-nav" aria-label="Main navigation">
        {links.slice(0, 3).map(([url, label]) => (
          <Link href={url} key={url}>
            {label}
          </Link>
        ))}
      </nav>
      <div className="header-actions">
        <Link href="/alerts" className="btn">
          Alerts +
        </Link>
        <Link href="/join" className="btn outline">
          Contribute →
        </Link>
      </div>
      <details className="mobile-nav">
        <summary className="btn outline">Menu</summary>
        <nav className="mobile-menu" aria-label="Mobile navigation">
          {[
            ...links,
            ["/contributor", "My workspace"],
            ["/contact", "Contact"],
          ].map(([url, label]) => (
            <Link href={url} key={url}>
              {label}
            </Link>
          ))}
        </nav>
      </details>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <h2>
        COME HUNGRY.
        <br />
        LEAVE CONNECTED.
      </h2>
      <nav aria-label="Footer navigation">
        {[
          ["/bhandaras", "Find food"],
          ["/regular-places", "Regular places"],
          ["/join", "Join the Samiti"],
          ["/contact", "Contact"],
          ["/privacy", "Privacy"],
          ["/terms", "Terms"],
          ["/guidelines", "Guidelines"],
          ["/contributor", "My workspace"],
        ].map(([url, label]) => (
          <Link href={url} key={url}>
            {label}
          </Link>
        ))}
      </nav>
      <MotionControl />
      <p className="mono">BHANDARA SAMITI / DELHI · EVERYONE IS WELCOME.</p>
    </footer>
  );
}
export function PageTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="page-title stack">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      {children && <div>{children}</div>}
    </header>
  );
}
export function Unavailable({ children }: { children?: React.ReactNode }) {
  return (
    <div className="notice info" role="status">
      <strong>We couldn’t load this right now.</strong>
      <p>
        {children ||
          "Please try again shortly. We only show listings we can verify."}
      </p>
      <Link className="text-link" href="/">
        Back to home →
      </Link>
    </div>
  );
}
