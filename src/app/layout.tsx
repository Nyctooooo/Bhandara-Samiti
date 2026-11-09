import type { Metadata } from "next";
import "./globals.css";
import { Header, Footer } from "@/components/shell";
import { SiteFrame } from "@/components/site-frame";
import { VisitorLocationProvider } from "@/components/visitor-location";
import { getLocale } from "@/lib/server/locale";
import { translate } from "@/lib/messages";
import { jsonLdScript, websiteJsonLd } from "@/lib/structured-data";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = (text: string) => translate(locale, text);
  return {
    metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
    title: {
      default: t("Bhandara Samiti — Free & low-cost community meals in Delhi."),
      template: "%s · Bhandara Samiti",
    },
    description: t(
      "Find free and low-cost bhandaras, langar and community meals in Delhi. Check price, schedule and latest confirmation before you go.",
    ),
    icons: { icon: "/icon.svg" },
    openGraph: {
      title: "Bhandara Samiti",
      description: t(
        "Free & low-cost community meals in Delhi. Check the written address, price and serving times before you go.",
      ),
      type: "website",
      locale: locale === "hi" ? "hi_IN" : "en_IN",
    },
  };
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const siteOrigin = process.env.APP_ORIGIN || "http://localhost:3000";
  return (
    <html lang={locale === "hi" ? "hi" : "en"} data-scroll-behavior="smooth">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(websiteJsonLd(siteOrigin)),
          }}
        />
        <a href="#main" className="skip" tabIndex={0}>
          {translate(locale, "Skip to content")}
        </a>
        <VisitorLocationProvider>
          <SiteFrame
            header={<Header locale={locale} />}
            footer={<Footer locale={locale} />}
          >
            {children}
          </SiteFrame>
        </VisitorLocationProvider>
      </body>
    </html>
  );
}
