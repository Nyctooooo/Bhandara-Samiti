import { headers } from "next/headers";
import { PageTitle } from "@/components/shell";
import { ApiForm } from "@/components/forms";
import { getLocale } from "@/lib/server/locale";
import { translator } from "@/lib/messages";
export async function generateMetadata() {
  const t = translator(await getLocale());
  return { title: t("Contact") };
}
export default async function Contact() {
  const nonce = (await headers()).get("x-nonce") || "";
  const t = translator(await getLocale());
  return (
    <div className="section stack contact-page">
      <PageTitle
        eyebrow={t("TALK TO THE SAMITI")}
        title={t("CONTACT THE TABLE.")}
      >
        <p>
          {t("Have a question, an idea or a community story? Leave a message for the team.")}
        </p>
      </PageTitle>
      <div className="workspace-grid">
        <div className="form-panel stack">
          <div className="spread">
            <h2>{t("SEND A NOTE.")}</h2>
            <span className="eyebrow">{t("01 / YOUR MESSAGE")}</span>
          </div>
          <ApiForm
            url="/api/public/contact"
            publicKind="contact"
            nonce={nonce}
            label={t("Send message →")}
            success={t("Message received. The Samiti will review it.")}
            fields={[
              {
                name: "name",
                label: t("Your name"),
                maxLength: 100,
              },
              { name: "email", label: t("Email"), type: "email", maxLength: 254 },
              {
                name: "subject",
                label: t("Subject"),
                maxLength: 150,
                wide: true,
              },
              {
                name: "message",
                label: t("Your message"),
                type: "textarea",
                maxLength: 4000,
                wide: true,
              },
            ]}
          />
        </div>
        <aside className="aside-card contact-aside">
          <span className="mono">{t("02 / THE RIGHT PLACE")}</span>
          <h2>{t("OTHER WAYS TO REACH US.")}</h2>
          <h3 className="mono">{t("REPORT A LISTING")}</h3>
          <p>
            {t("Use “Report incorrect information” on a listing so the team can find and review the right meal quickly.")}
          </p>
          <hr className="rule" />
          <h3 className="mono">{t("CAMPUS PARTNERS")}</h3>
          <p>
            {t("Want to bring Bhandara Samiti to another campus? Tell us where and who can verify listings locally in your message.")}
          </p>
          <p className="contact-privacy">
            {t("Messages and contact details are private to the moderation team.")}
          </p>
        </aside>
      </div>
    </div>
  );
}
