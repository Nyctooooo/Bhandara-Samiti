import type { Metadata } from "next";
import "./globals.css";
import { Header, Footer } from "@/components/shell";
import { SiteFrame } from "@/components/site-frame";
import { VisitorLocationProvider } from "@/components/visitor-location";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
  title: {
    default: "Bhandara Samiti — Free & low-cost community meals in Delhi.",
    template: "%s · Bhandara Samiti",
  },
  description:
    "Find free and low-cost bhandaras, langar and community meals in Delhi. Check price, schedule and latest confirmation before you go.",
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "Bhandara Samiti",
    description: "Free & low-cost community meals in Delhi. Check the written address, price and serving times before you go.",
    type: "website",
    locale: "en_IN",
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="skip" tabIndex={0}>
          Skip to content
        </a>
        <VisitorLocationProvider>
          <SiteFrame header={<Header />} footer={<Footer />}>
            {children}
          </SiteFrame>
        </VisitorLocationProvider>
      </body>
    </html>
  );
}
