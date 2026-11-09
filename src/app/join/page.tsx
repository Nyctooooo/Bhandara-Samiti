import Link from "next/link";
import { PageTitle } from "@/components/shell";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";

export async function generateMetadata() {
  const t = translator(await getLocale());
  return { title: t("Join the Samiti") };
}

export default async function Join() {
  const t = translator(await getLocale());
  return (
    <div className="section stack join-page">
      <div className="join-intro">
        <PageTitle
          eyebrow={t("MANY HANDS. ONE TABLE.")}
          title={t("JOIN THE SAMITI.")}
        >
          <p className="join-deck">{t("Good information is part of the meal.")}</p>
          <p>
            {t("Know a community serving food? Help students find it. Apply to become a verified contributor.")}
          </p>
        </PageTitle>
        <aside className="join-statement">
          <span className="mono">{t("DELHI / COMMUNITY TABLE")}</span>
          <p className="display">{t("PEOPLE MAKE THE MAP.")}</p>
          <span className="mono">{t("VERIFY / PUBLISH / UPDATE")}</span>
        </aside>
      </div>
      <section className="stack help-section">
        <div className="spread">
          <h2>{t("HOW YOU CAN HELP.")}</h2>
          <span className="eyebrow">{t("MANY HANDS. ONE TABLE.")}</span>
        </div>
        <div className="help-cards">
          <article>
            <span className="eyebrow">{t("01 / VERIFY")}</span>
            <h3>{t("Check before they travel.")}</h3>
            <p>
              {t("Confirm whether a bhandara is actually serving before students travel.")}
            </p>
          </article>
          <article>
            <span className="eyebrow">{t("02 / PUBLISH")}</span>
            <h3>{t("Make it easy to find.")}</h3>
            <p>{t("Add clear location, entrance, timing and access details.")}</p>
          </article>
          <article>
            <span className="eyebrow">{t("03 / KEEP IT FRESH")}</span>
            <h3>{t("Good information moves.")}</h3>
            <p>{t("Update, close or correct listings as conditions change.")}</p>
          </article>
        </div>
      </section>
      <div className="two join-lower">
        <div className="join-eligibility stack">
          <span className="mono">{t("ACCURACY > SPEED")}</span>
          <h2>{t("WHO SHOULD JOIN?")}</h2>
          <p>
            {t("Know a community serving food? Help students find it. Apply to become a verified contributor.")}
          </p>
          <p>
            {t("Prefer to follow along? Join area alerts for new approved listings and serving confirmations.")}
          </p>
          <Link href="/alerts" className="text-link">
            {t("Join the alerts →")}
          </Link>
        </div>
        <div className="form-panel stack join-ready">
          <span className="eyebrow">{t("YOUR NEXT STEP")}</span>
          <h2>{t("READY TO HELP?")}</h2>
          <p>{t("Applications are reviewed before publishing access is enabled.")}</p>
          <ol className="stack pl-6 list-decimal">
            <li>{t("Sign in with your email and tell us about your organization.")}</li>
            <li>
              {t("The Samiti reviews your application and verifies your contributor account.")}
            </li>
            <li>{t("Add a bhandara or regular service. Submit it for review.")}</li>
            <li>
              {t("Once approved, it appears in nearby discovery. Keep its serving status up to date.")}
            </li>
          </ol>
          <Link href="/contributor/apply" className="btn">
            {t("Start contributor application →")}
          </Link>
          <Link href="/guidelines" className="text-link">
            {t("Read contributor principles →")}
          </Link>
          <Link href="/moderator-apply" className="text-link">
            {t("Help moderate Bhandara Samiti →")}
          </Link>
          <Link href="/contributor" className="text-link">
            {t("Already a member? Open your workspace →")}
          </Link>
        </div>
      </div>
    </div>
  );
}
