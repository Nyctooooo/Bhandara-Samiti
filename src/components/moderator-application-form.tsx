"use client";

import { useState } from "react";
import { Captcha, Fields, post } from "./forms";

export function ModeratorApplicationForm({ nonce }: { nonce: string }) {
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  return (
    <form
      className="application-editorial moderator-application-layout"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        setMessage("");
        const values = Object.fromEntries(new FormData(event.currentTarget));
        const payload = {
          ...values,
          acknowledged_private_information: values.acknowledged_private_information === "on",
          acknowledged_confidentiality: values.acknowledged_confidentiality === "on",
          acknowledged_revocation: values.acknowledged_revocation === "on",
          acknowledgement_version: "2026-09-16",
        };
        try {
          await post("/api/public/moderator-application", { payload, token });
          setMessage("Thanks for applying. Your application has been submitted for review.");
          event.currentTarget.reset();
        } catch (submissionError) {
          setError(submissionError instanceof Error ? submissionError.message : "Please try again.");
        } finally {
          setBusy(false);
          setToken("");
        }
      }}
    >
      <header className="moderator-application-header">
        <aside className="application-intro">
          <span className="mono">MODERATOR APPLICATION</span>
          <h2>APPLY TO HELP<br />KEEP THE<br /><em>TABLE TRUSTED.</em></h2>
          <p>Bring care, judgment and a little time to the people keeping community meals findable and reliable.</p>
          <p className="mono">APPLICATIONS ARE REVIEWED BY THE OWNER.</p>
        </aside>
        <div className="application-form-head">
          <span className="eyebrow">MANY HANDS. CLEAR INFORMATION.</span>
          <h1>HELP THE<br />SAMITI.</h1>
          <div className="application-commitment">
            <span className="eyebrow">A RESPONSIBLE ROLE</span>
            <p>Moderators handle private contributor information and community trust. This application is separate from contributor registration.</p>
          </div>
        </div>
      </header>
      <div className="application-form-body">
        <section className="application-group application-personal" aria-labelledby="personal-details-heading">
          <h2 id="personal-details-heading" className="application-group-title">Personal details</h2>
          <Fields fields={[
            { name: "full_name", label: "Full name", maxLength: 120 },
            { name: "email", label: "Email", type: "email", maxLength: 254 },
            { name: "city_area", label: "City / area", maxLength: 160 },
            { name: "languages", label: "Languages you are comfortable with", maxLength: 300 },
          ]} />
        </section>
        <section className="application-group" aria-labelledby="about-you-heading">
          <h2 id="about-you-heading" className="application-group-title">About you</h2>
          <Fields fields={[{ name: "about", label: "Tell us about yourself", type: "textarea", minLength: 20, maxLength: 2000, wide: true }]} />
          <Fields fields={[{ name: "motivation", label: "Why do you want to help Bhandara Samiti?", type: "textarea", minLength: 20, maxLength: 2000, wide: true }]} />
        </section>
        <section className="application-group" aria-labelledby="help-heading">
          <h2 id="help-heading" className="application-group-title">How you can help</h2>
          <Fields fields={[{ name: "management_help", label: "How can you help with moderation or management?", type: "textarea", minLength: 20, maxLength: 2000, wide: true }]} />
          <div className="application-help-row">
            <Fields fields={[{ name: "experience", label: "Relevant experience (optional)", type: "textarea", required: false, maxLength: 2000, wide: true }]} />
            <Fields fields={[{ name: "weekly_availability", label: "How much time can you give per week?", options: [["1-2", "1–2 hours"], ["3-5", "3–5 hours"], ["6-10", "6–10 hours"], ["10+", "10+ hours"]] }]} />
          </div>
        </section>
        <section className="application-group" aria-labelledby="final-note-heading">
          <h2 id="final-note-heading" className="application-group-title">Final note</h2>
          <Fields fields={[{ name: "additional_info", label: "Anything else we should know? (optional)", type: "textarea", required: false, maxLength: 2000, wide: true }]} />
        </section>
        <section className="application-group application-responsibility" aria-labelledby="responsibility-heading">
          <h2 id="responsibility-heading" className="application-group-title">Responsibility</h2>
          <fieldset className="application-form-ack stack-sm">
            <legend>Before you submit</legend>
            <label className="checkbox-row"><input type="checkbox" name="acknowledged_private_information" required />I understand moderator access involves handling private information responsibly.</label>
            <label className="checkbox-row"><input type="checkbox" name="acknowledged_confidentiality" required />I agree not to share contributor evidence or internal moderation details.</label>
            <label className="checkbox-row"><input type="checkbox" name="acknowledged_revocation" required />I understand moderator access can be suspended or revoked.</label>
          </fieldset>
          <p className="application-form-privacy muted">Your information is used to evaluate moderator applications and is visible only to authorized owner/admin systems. Applying does not guarantee access. Accepted moderators take on additional security and privacy responsibilities.</p>
          <div className="application-form-captcha"><Captcha action="moderator-application" nonce={nonce} onToken={setToken} /></div>
          <div className="application-form-submit" aria-live="polite">
            {error && <p className="notice error" role="alert">{error}</p>}
            {message && <p className="notice" role="status">{message}</p>}
            <button className="btn" disabled={busy || !token}>{busy ? "Submitting…" : "Submit application →"}</button>
          </div>
        </section>
      </div>
    </form>
  );
}