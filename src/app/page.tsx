import Image from "next/image";
import Link from "next/link";
import { Finder } from "@/components/finder";
import { filterSchema } from "@/lib/domain";
import { getAreas } from "@/lib/server/data";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export const dynamic = "force-dynamic";
export default async function Home() {
  const locale = await getLocale();
  const t = translator(locale);
  const coffee = process.env.BUY_ME_A_COFFEE_URL;
  const coffeeURL =
    coffee &&
    /^https:\/\/(www\.)?buymeacoffee\.com\/[A-Za-z0-9_-]+\/?$/.test(coffee)
      ? coffee
      : null;
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            {t("DELHI / COME HUNGRY. EVERYONE IS WELCOME.")}
          </span>
          <h1>
            {locale === "en" ? (
              <>
                FREE &amp;
                <br />
                LOW-COST.
                <br />
                IN DELHI.
              </>
            ) : (
              t("FREE & LOW-COST. IN DELHI.")
            )}
          </h1>
          <p className="muted">
            {t("Find free and low-cost community meals across Delhi. Check the address and serving details before you go.")}
          </p>
          <div className="row">
            <Link className="btn" href="#find-food">{t("Find food →")}</Link>
            <Link className="btn outline" href="#campus">
              {t("Choose campus / area")}
            </Link>
          </div>
          <span className="mono text-[#23563c]">
            {t("NO ACCOUNT NEEDED TO EAT. NO ONE LEFT OUT.")}
          </span>
        </div>
        <div className="hero-art">
          <Image
            className="float-art"
            src="/art/hero-cutout.png"
            style={{ height: "auto" }}
            alt="A thali of rice, roti and curry beneath a blue location pin"
            width={570}
            height={570}
            sizes="(max-width: 700px) 1px, 42vw"
            preload
          />
          <span className="sticker">
            ONE TABLE.
            <br />
            MANY PLATES.
          </span>
        </div>
      </section>
      <section className="mobile-hero">
        <span className="eyebrow">{t("DELHI / ONE TABLE. EVERYONE WELCOME.")}</span>
        <div className="art-poster">
          <h1>
            {locale === "en" ? (
              <>
                FREE &amp;
                <br />
                LOW-COST MEALS.
              </>
            ) : (
              t("FREE & LOW-COST. IN DELHI.")
            )}
          </h1>
          <Image
            className="float-art"
            src="/art/hero-cutout.png"
            style={{ height: "auto" }}
            alt="A welcoming thali of rice, roti and curry"
            width={240}
            height={240}
            sizes="(max-width:700px) 65vw, 1px"
            preload
          />
          <span className="sticker">
            COME
            <br />
            HUNGRY.
          </span>
        </div>
        <p className="muted">
          {t("Find free and low-cost community meals across Delhi. Check the address and serving details before you go.")}
        </p>
        <div className="row">
          <Link className="btn" href="#find-food">{t("Find food →")}</Link>
          <Link className="btn outline" href="#campus">
            {t("Choose campus / area")}
          </Link>
        </div>
      </section>
      <div className="ribbon" aria-hidden="true">
        {["NSUT", "DTU", "IGDTUW", "IIT DELHI", "IIIT DELHI", "ONE TABLE."].map(
          (name) => (
            <span key={name}>{name}</span>
          ),
        )}
      </div>
      <Finder filters={filterSchema.parse({})} areas={await getAreas()} compact />
      <section className="section posters home-features">
        <article className="poster violet regular-feature">
          <span className="eyebrow">01 / REGULAR PLACES</span>
          <h2>
            SOME TABLES
            <br />
            OPEN EVERY DAY.
          </h2>
          <p>
            Find recurring langar and regular community meals. Check today’s
            schedule before you go.
          </p>
          <Image
            className="feature-art"
            src="/art/serving-stack.png"
            alt=""
            width={340}
            height={300}
            sizes="340px"
          />
          <Link className="btn lime full" href="/regular-places">
            Explore regular places →
          </Link>
        </article>
        <article className="poster cobalt alerts-feature">
          <span className="eyebrow">02 / SAMITI ALERTS</span>
          <h2>
            GOOD FOOD.
            <br />
            GREAT TIMING.
          </h2>
          <p>Follow your area. Get a heads-up when food is serving nearby.</p>
          <div className="feature-notes">
            <span className="mono">FOLLOW YOUR AREA</span>
            <p>
              New approved listings.
              <br />
              Fresh serving confirmations.
            </p>
            <span className="mono">CHECK THE LISTING BEFORE YOU GO.</span>
          </div>
          <Link className="btn lime full" href="/alerts">
            Join the alerts →
          </Link>
        </article>
      </section>
      <section className="section coffee-section">
        <div className="coffee">
          <div className="stack">
            <span className="mono">SUPPORT THE CREATOR</span>
            <h2>
              ONE COFFEE.
              <br />
              BIG THANKS.
            </h2>
            <p>
              Enjoy using Bhandara Samiti? Buy me a coffee to support the work
              behind the site.
            </p>
            {coffeeURL ? (
              <a
                className="btn"
                href={coffeeURL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buy me a coffee →
              </a>
            ) : (
              <div>
                <button
                  className="btn"
                  disabled
                  aria-describedby="coffee-status"
                >
                  Buy me a coffee →
                </button>
                <p id="coffee-status" className="text-sm mt-2">
                  Creator support will open soon.
                </p>
              </div>
            )}
            <p className="text-sm">
              Totally optional. Finding food here stays free.
            </p>
          </div>
          <Image src="/art/coffee.svg" alt="" width={280} height={240} />
        </div>
      </section>
    </>
  );
}
