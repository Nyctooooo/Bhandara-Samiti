"use client";

import { useState } from "react";
import { moderatorApplicationSchema } from "@/lib/domain";
import { Captcha, Fields, post, focusFormError } from "./forms";

export function ModeratorApplicationForm({ nonce }: { nonce: string }) {
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [verificationError, setVerificationError] = useState("");
  const [captchaVersion, setCaptchaVersion] = useState(0);
  return (
    <form
      className="application-editorial moderator-application-layout"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        setError(""); setErrors({}); setMessage(""); setVerificationError("");
        const data = new FormData(form);
        const payload = Object.fromEntries(Object.keys(moderatorApplicationSchema.shape).map((name) => [name,
          name === "acknowledgement_version" ? "2026-09-16" : name.startsWith("acknowledged_") ? data.get(name) === "on" : String(data.get(name) ?? ""),
        ]));
        const parsed = moderatorApplicationSchema.safeParse(payload);
        if (!parsed.success) {
          const fields = Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message]));
          setErrors(fields); focusFormError(form, fields); return;
        }
        if (!token) { setVerificationError("Please complete the verification."); return; }
        setBusy(true);
        try {
          await post("/api/public/moderator-application", { payload: parsed.data, token, website: String(data.get("website") ?? "") });
          setMessage("Thanks for applying. Your application has been submitted for review.");
          form.reset();
        } catch (submissionError) {
          const fields = Object.fromEntries(Object.entries((submissionError as { fields?: Record<string,string> }).fields || {}).map(([key,value]) => [key.replace(/^payload\./,""),value]));
          if (Object.keys(fields).some((key) => Object.hasOwn(moderatorApplicationSchema.shape, key))) {
            setErrors(fields); focusFormError(form, fields);
          } else {
            const message = submissionError instanceof Error ? submissionError.message : "Please try again.";
            if (fields.token || /verification/i.test(message)) setVerificationError(fields.token || message);
            else setError(message);
          }
        } finally {
          setBusy(false); setToken(""); setCaptchaVersion((version) => version + 1);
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
          <Fields errors={errors} fields={[
            { name: "full_name", label: "Full name", maxLength: 120 },
            { name: "email", label: "Email", type: "email", maxLength: 254 },
            { name: "city_area", label: "City / area", maxLength: 160 },
            { name: "languages", label: "Languages you are comfortable with", maxLength: 300 },
          ]} />
        </section>
        <section className="application-group" aria-labelledby="about-you-heading">
          <h2 id="about-you-heading" className="application-group-title">About you</h2>
          <Fields errors={errors} fields={[{ name: "about", label: "Tell us about yourself", type: "textarea", minLength: 20, maxLength: 2000, wide: true }]} />
          <Fields errors={errors} fields={[{ name: "motivation", label: "Why do you want to help Bhandara Samiti?", type: "textarea", minLength: 20, maxLength: 2000, wide: true }]} />
        </section>
        <section className="application-group" aria-labelledby="help-heading">
          <h2 id="help-heading" className="application-group-title">How you can help</h2>
          <Fields errors={errors} fields={[{ name: "management_help", label: "How can you help with moderation or management?", type: "textarea", minLength: 20, maxLength: 2000, wide: true }]} />
          <div className="application-help-row">
            <Fields errors={errors} fields={[{ name: "experience", label: "Relevant experience (optional)", type: "textarea", required: false, maxLength: 2000, wide: true }]} />
            <Fields errors={errors} fields={[{ name: "weekly_availability", label: "How much time can you give per week?", options: [["1-2", "1–2 hours"], ["3-5", "3–5 hours"], ["6-10", "6–10 hours"], ["10+", "10+ hours"]] }]} />
          </div>
        </section>
        <section className="application-group" aria-labelledby="final-note-heading">
          <h2 id="final-note-heading" className="application-group-title">Final note</h2>
          <Fields errors={errors} fields={[{ name: "additional_info", label: "Anything else we should know? (optional)", type: "textarea", required: false, maxLength: 2000, wide: true }]} />
        </section>
        <section className="application-group application-responsibility" aria-labelledby="responsibility-heading">
          <h2 id="responsibility-heading" className="application-group-title">Responsibility</h2>
          <fieldset className="application-form-ack stack-sm">
            <legend>Before you submit</legend>
            <label className="checkbox-row"><input type="checkbox" name="acknowledged_private_information" required aria-invalid={!!errors.acknowledged_private_information} aria-describedby={errors.acknowledged_private_information ? "acknowledged_private_information-error" : undefined} />I understand moderator access involves handling private information responsibly.</label>
            {errors.acknowledged_private_information && <p id="acknowledged_private_information-error" className="field-error">{errors.acknowledged_private_information}</p>}
            <label className="checkbox-row"><input type="checkbox" name="acknowledged_confidentiality" required aria-invalid={!!errors.acknowledged_confidentiality} aria-describedby={errors.acknowledged_confidentiality ? "acknowledged_confidentiality-error" : undefined} />I agree not to share contributor evidence or internal moderation details.</label>
            {errors.acknowledged_confidentiality && <p id="acknowledged_confidentiality-error" className="field-error">{errors.acknowledged_confidentiality}</p>}
            <label className="checkbox-row"><input type="checkbox" name="acknowledged_revocation" required aria-invalid={!!errors.acknowledged_revocation} aria-describedby={errors.acknowledged_revocation ? "acknowledged_revocation-error" : undefined} />I understand moderator access can be suspended or revoked.</label>
            {errors.acknowledged_revocation && <p id="acknowledged_revocation-error" className="field-error">{errors.acknowledged_revocation}</p>}
          </fieldset>
          <p className="application-form-privacy muted">Your information is used to evaluate moderator applications and is visible only to authorized owner/admin systems. Applying does not guarantee access. Accepted moderators take on additional security and privacy responsibilities.</p>
          <label hidden>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <div className="application-form-captcha"><Captcha key={captchaVersion} action="moderator-application" nonce={nonce} onToken={setToken} />{verificationError && <p className="notice error" role="alert">{verificationError}</p>}</div>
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