import Image from "next/image";
import Link from "next/link";
import { PageTitle } from "@/components/shell";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";

export async function generateMetadata() {
  const t = translator(await getLocale());
  return { title: t("About the Samiti") };
}

export default async function About() {
  const t = translator(await getLocale());
  return (
    <div className="section stack about-page">
      <PageTitle
        eyebrow={t("DELHI / EVERYONE IS WELCOME")}
        title={t("ONE TABLE. MANY PLATES.")}
      >
        <p>
          {t("Bhandara Samiti helps students and neighbours find free and low-cost community meals around them.")}
        </p>
      </PageTitle>
      <div className="two about-editorial">
        <div className="prose">
          <span className="eyebrow">{t("01 / THE OPEN TABLE")}</span>
          <h2>{t("COME AS YOU ARE.")}</h2>
          <p>
            {t("Find one-off bhandaras and recurring langar, check when food is served, and open directions to the serving point. No account is needed to browse or eat.")}
          </p>
          <span className="eyebrow">{t("02 / GOOD INFORMATION")}</span>
          <h2>{t("KEEP IT CURRENT.")}</h2>
          <p>
            {t("Verified contributors prepare listings, and the Samiti reviews them before publication. “Scheduled now” follows the listed IST serving window; “Confirmed now” also has a recent on-site confirmation. A timetable alone doesn’t verify live serving.")}
          </p>
          <span className="eyebrow">{t("03 / PASS IT ON")}</span>
          <h2>{t("DO A LITTLE GOOD.")}</h2>
          <p>
            {t("Report a changed location, follow your area, or apply to contribute. Every accurate update helps someone find their next meal.")}
          </p>
          <Link className="btn" href="/join">
            {t("Join the Samiti →")}
          </Link>
        </div>
        <div className="poster violet about-note">
          <span className="mono">{t("ONE TABLE / MANY PLATES")}</span>
          <h2>{t("NO ACCOUNT NEEDED TO EAT.")}</h2>
          <p>
            {t("Students. Neighbours. Everyone.")}
            <br />
            {t("Come as you are.")}
          </p>
          <Image
            src="/art/hero-cutout.png"
            width={500}
            height={500}
            alt={t("A thali of rice, roti and curry")}
            className="about-art"
          />
          <span className="mono">{t("DELHI / EVERYONE IS WELCOME")}</span>
        </div>
      </div>
    </div>
  );
}
