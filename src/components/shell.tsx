import Link from "next/link";
import { MotionControl } from "./tools";
import { PublicNavLink } from "./public-nav-link";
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
          <PublicNavLink href={url} key={url}>
            {label}
          </PublicNavLink>
        ))}
      </nav>
      <div className="header-actions">
        <span className="masthead-note mono">
          DELHI /<br />
          COMMUNITY TABLE
        </span>
        <PublicNavLink href="/alerts" className="btn">
          Alerts +
        </PublicNavLink>
        <PublicNavLink href="/join" className="btn outline">
          Contribute →
        </PublicNavLink>
      </div>
      <details className="mobile-nav">
        <summary className="btn outline">Menu</summary>
        <nav className="mobile-menu" aria-label="Mobile navigation">
          {[
            ...links,
            ["/contributor", "My workspace"],
            ["/contact", "Contact"],
          ].map(([url, label]) => (
            <PublicNavLink href={url} key={url}>
              {label}
            </PublicNavLink>
          ))}
        </nav>
      </details>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-topline">
        <span className="mono">09 / END OF TABLE</span>
        <span className="mono">BHANDARA SAMITI / DELHI</span>
      </div>
      <div className="footer-poster">
        <h2>
          COME HUNGRY.
          <br />
          LEAVE CONNECTED.
        </h2>
        <div className="footer-community">
          <p className="footer-community-label mono">
            GOOD FOOD. GOOD NEIGHBOURS.
          </p>
          <p>
            A shared meal brings us closer.
            <br />
            Help someone find their place at the table.
          </p>
          <span className="footer-stamp">
            EVERYONE
            <br />
            IS WELCOME.
          </span>
        </div>
      </div>
      <div className="footer-bottom">
        <nav aria-label="Footer navigation">
          {[
            {
              title: "DISCOVER",
              items: [
                ["/bhandaras", "Find food"],
                ["/regular-places", "Regular places"],
              ],
            },
            {
              title: "CONTRIBUTE",
              items: [
                ["/join", "Join the Samiti"],
                ["/contributor", "My workspace"],
                ["/moderator-apply", "Help moderate Bhandara Samiti"],
              ],
            },
            {
              title: "INFO",
              items: [
                ["/contact", "Contact"],
                ["/privacy", "Privacy"],
                ["/terms", "Terms"],
                ["/guidelines", "Guidelines"],
              ],
            },
          ].map(({ title, items }) => (
            <div className="footer-link-group" key={title}>
              <h3 className="mono">{title}</h3>
              {items.map(([url, label]) => (
                <Link href={url} key={url}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="footer-signoff">
          <p className="display">
            ONE TABLE.
            <br />
            MANY PLATES.
          </p>
          <p className="footer-invitation">
            Find your next community meal. No account needed to browse.
          </p>
          <Link className="text-link footer-find" href="/bhandaras">
            Find food in Delhi →
          </Link>
          <a
            className="text-link footer-linkedin"
            href="https://www.linkedin.com/in/yaxxhey"
            target="_blank"
            rel="noopener noreferrer"
          >
            Connect on LinkedIn ↗
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <MotionControl />
        </div>
      </div>
      <div className="footer-colophon">
        <p>
          © {new Date().getFullYear()} Bhandara Samiti. All rights reserved.
        </p>
        <p>Made for Delhi. Open to everyone.</p>
      </div>
    </footer>
  );
}
export function PageTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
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
          "Please try again shortly. Approved listings will appear when they are available."}
      </p>
      <Link className="text-link" href="/">
        Back to home →
      </Link>
    </div>
  );
}
