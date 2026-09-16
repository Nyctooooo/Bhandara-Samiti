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
      className="stack"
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
      <Fields
        fields={[
          { name: "full_name", label: "Full name", maxLength: 120 },
          { name: "email", label: "Email", type: "email", maxLength: 254 },
          { name: "city_area", label: "City / area", maxLength: 160 },
          { name: "about", label: "Tell us about yourself", type: "textarea", minLength: 20, maxLength: 2000, wide: true },
          { name: "motivation", label: "Why do you want to help Bhandara Samiti?", type: "textarea", minLength: 20, maxLength: 2000, wide: true },
          { name: "management_help", label: "How can you help with moderation or management?", type: "textarea", minLength: 20, maxLength: 2000, wide: true },
          { name: "weekly_availability", label: "How much time can you give per week?", options: [["1-2", "1–2 hours"], ["3-5", "3–5 hours"], ["6-10", "6–10 hours"], ["10+", "10+ hours"]] },
          { name: "languages", label: "Languages you are comfortable with", maxLength: 300 },
          { name: "experience", label: "Relevant experience (optional)", type: "textarea", required: false, maxLength: 2000, wide: true },
          { name: "additional_info", label: "Anything else we should know? (optional)", type: "textarea", required: false, maxLength: 2000, wide: true },
        ]}
      />
      <fieldset className="stack-sm">
        <legend>Before you submit</legend>
        <label className="checkbox-row"><input type="checkbox" name="acknowledged_private_information" required />I understand moderator access involves handling private information responsibly.</label>
        <label className="checkbox-row"><input type="checkbox" name="acknowledged_confidentiality" required />I agree not to share contributor evidence or internal moderation details.</label>
        <label className="checkbox-row"><input type="checkbox" name="acknowledged_revocation" required />I understand moderator access can be suspended or revoked.</label>
      </fieldset>
      <p className="muted">Your information is used to evaluate moderator applications and is visible only to authorized owner/admin systems. Applying does not guarantee access. Accepted moderators take on additional security and privacy responsibilities.</p>
      <Captcha action="moderator-application" nonce={nonce} onToken={setToken} />
      <div aria-live="polite">
        {error && <p className="notice error" role="alert">{error}</p>}
        {message && <p className="notice" role="status">{message}</p>}
      </div>
      <button className="btn" disabled={busy || !token}>{busy ? "Submitting…" : "Submit application →"}</button>
    </form>
  );
}