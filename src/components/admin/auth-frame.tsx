import Link from "next/link";
import { AdminArt } from "./art";
export function AdminAuthFrame({
  step,
  title,
  copy,
  children,
}: {
  step: string;
  title: string;
  copy: string;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-auth">
      <header className="admin-auth-top">
        <Link href="/" className="admin-brand">
          <span>
            <strong>BHANDARA.</strong>
            <br />
            <small>SAMITI / ADMIN</small>
          </span>
        </Link>
        <Link className="text-link" href="/">
          Public site ↗
        </Link>
      </header>
      <div className="admin-auth-grid">
        <section className="admin-auth-editorial">
          <span className="admin-badge">PRIVATE ACCESS / HIGH STANDARDS</span>
          <h1>
            THE CITY
            <br />
            IS IN <em>GOOD</em>
            <br />
            HANDS.
          </h1>
          <AdminArt kind="hero" hero />
          <p className="mono">
            A LITTLE CHAOS. A LOT OF CARE.
            <br />
            NYCTO’S COMMAND CENTER.
          </p>
        </section>
        <section className="admin-auth-panel">
          <span className="mono admin-eyebrow">{step}</span>
          <h2>{title}</h2>
          <p className="muted">{copy}</p>
          {children}
          <div className="admin-auth-bottom">
            <span className="mono">CONTRIBUTOR?</span>
            <Link className="text-link" href="/auth/sign-in?next=/contributor">
              Use email sign-in ↗
            </Link>
          </div>
        </section>
      </div>
      <footer className="admin-auth-footer mono">
        FOR THE PEOPLE WHO KEEP THE GOOD GOING.
      </footer>
    </div>
  );
}
