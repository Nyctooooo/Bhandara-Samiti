import Link from "next/link";
import { MotionControl } from "./tools";
import { PublicNavLink } from "./public-nav-link";
import { MobileNav } from "./mobile-nav";
import { LanguageToggle } from "./language-toggle";
import { translator, type Locale } from "@/lib/messages";
import { getLocale } from "@/lib/server/locale";
const links = [
  ["/bhandaras", "Find food"],
  ["/map", "Map view"],
  ["/upcoming", "Upcoming"],
  ["/regular-places", "Regular places"],
  ["/about", "About"],
  ["/alerts", "Alerts +"],
  ["/join", "Contribute →"],
] as const;
export function Header({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return (
    <header className="header">
      <Link className="brand" href="/" aria-label="Bhandara Samiti home">
        <strong>BHANDARA.</strong>
        <small>SAMITI / DELHI</small>
      </Link>
      <nav className="desktop-nav" aria-label={t("Main navigation")}>
        {links.slice(0, 4).map(([url, label]) => (
          <PublicNavLink href={url} key={url}>
            {t(label)}
          </PublicNavLink>
        ))}
      </nav>
      <div className="header-actions">
        <span className="masthead-note mono">
          DELHI /<br />
          COMMUNITY TABLE
        </span>
        <PublicNavLink href="/alerts" className="btn">
          {t("Alerts +")}
        </PublicNavLink>
        <PublicNavLink href="/join" className="btn outline">
          {t("Contribute →")}
        </PublicNavLink>
      </div>
      <MobileNav
        locale={locale}
        links={[
          ...links,
          ["/contributor", "My workspace"],
          ["/contact", "Contact"],
        ]}
      />
      <LanguageToggle locale={locale} />
    </header>
  );
}
export function Footer({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return (
    <footer className="footer">
      <div className="footer-topline">
        <span className="mono">{t("09 / END OF TABLE")}</span>
        <span className="mono">BHANDARA SAMITI / DELHI</span>
      </div>
      <div className="footer-poster">
        <h2>{t("COME HUNGRY. LEAVE CONNECTED.")}</h2>
        <div className="footer-community">
          <p className="footer-community-label mono">
            {t("GOOD FOOD. GOOD NEIGHBOURS.")}
          </p>
          <p>
            {t("A shared meal brings us closer. Help someone find their place at the table.")}
          </p>
          <span className="footer-stamp">
            {t("EVERYONE IS WELCOME.")}
          </span>
        </div>
      </div>
      <div className="footer-bottom">
        <nav aria-label={t("Footer navigation")}>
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
              <h3 className="mono">{t(title)}</h3>
              {items.map(([url, label]) => (
                <Link href={url} key={url}>
                  {t(label)}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="footer-signoff">
          <p className="display">{t("ONE TABLE. MANY PLATES.")}</p>
          <p className="footer-invitation">
            {t("Find your next community meal. No account needed to browse.")}
          </p>
          <Link className="text-link footer-find" href="/bhandaras">
            {t("Find food in Delhi →")}
          </Link>
          <a
            className="text-link footer-linkedin"
            href="https://www.linkedin.com/in/yaxxhey"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Connect on LinkedIn")} ↗
            <span className="sr-only">{t(" (opens in a new tab)")}</span>
          </a>
          <MotionControl locale={locale} />
        </div>
      </div>
      <div className="footer-colophon">
        <p>
          © {new Date().getFullYear()} Bhandara Samiti. {t("All rights reserved.")}
        </p>
        <p>{t("Made for Delhi. Open to everyone.")}</p>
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
export async function Unavailable({ children }: { children?: React.ReactNode }) {
  const t = translator(await getLocale());
  return (
    <div className="notice info" role="status">
      <strong>{t("We couldn’t load this right now.")}</strong>
      <p>
        {children ||
          t("Please try again shortly. Approved listings will appear when they are available.")}
      </p>
      <Link className="text-link" href="/">
        {t("Back to home →")}
      </Link>
    </div>
  );
}
