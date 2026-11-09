import Link from "next/link";
import { PageTitle } from "./shell";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";

export async function ApplicationFrame({ children }: { children: React.ReactNode }) {
  const t = translator(await getLocale());
  return (
    <div className="application-editorial">
      <aside className="application-intro">
        <span className="mono">{t("CONTRIBUTOR APPLICATION")}</span>
        <h2>{t("BECOME A TRUSTED CONTRIBUTOR.")}</h2>
        <p>
          {t("Good information is part of the meal. Help your community find a place at the table.")}
        </p>
        <div className="application-checklist">
          <h3 className="mono">{t("BEFORE YOU APPLY")}</h3>
          <ol>
            <li>{t("Verify what you publish")}</li>
            <li>{t("Use exact entrances and landmarks")}</li>
            <li>{t("Close listings when service ends")}</li>
            <li>{t("Correct mistakes quickly")}</li>
          </ol>
        </div>
        <p className="mono">
          {t("APPLICATIONS ARE REVIEWED BEFORE PUBLISHING ACCESS IS ENABLED.")}
        </p>
      </aside>
      <div className="application-form stack">
        <PageTitle
          eyebrow={t("MANY HANDS. ONE TABLE.")}
          title={t("PUT GOOD FOOD ON THE MAP.")}
        />
        <div className="application-commitment">
          <span className="eyebrow">{t("THE CONTRIBUTOR COMMITMENT")}</span>
          <p>
            {t("Verify carefully. Publish clearly. Keep your information current.")}
          </p>
        </div>
        {children}
        <Link className="btn outline" href="/join">
          {t("← Back to the Samiti")}
        </Link>
      </div>
    </div>
  );
}
