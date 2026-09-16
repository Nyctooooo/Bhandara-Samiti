"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Captcha, post } from "@/components/forms";
export function AdminLoginForm({ nonce }: { nonce: string }) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [captchaVersion, setCaptchaVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        const form = event.currentTarget;
        const values = new FormData(form);
        try {
          const result = await post("/api/samiti-hq/auth", {
            action: "login",
            email: values.get("email"),
            password: values.get("password"),
            token,
          });
          form.reset();
          setVerified(true);
          router.replace(result.next === "/moderation/mfa" ? result.next : "/samiti-hq/mfa");
          router.refresh();
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Sign-in is unavailable. Try again.",
          );
          setToken("");
          setCaptchaVersion((v) => v + 1);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">
        Email address
        <input
          type="email"
          name="email"
          autoComplete="username"
          required
          maxLength={254}
          disabled={busy || verified}
          placeholder="you@example.com"
        />
      </label>
      <div className="field">
        <label htmlFor="admin-password">Password</label>
        <span className="admin-password-field">
          <input
            type={visible ? "text" : "password"}
            name="password"
            id="admin-password"
            autoComplete="current-password"
            required
            maxLength={1024}
            disabled={busy || verified}
          />
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? "Hide" : "Show"}
          </button>
        </span>
      </div>
      <Captcha
        key={captchaVersion}
        action="admin_login"
        nonce={nonce}
        onToken={setToken}
      />
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {verified && (
        <p className="notice" role="status">
          Password verified. Continue with your authenticator.
        </p>
      )}
      <button
        className="btn admin-primary"
        disabled={busy || !token || verified}
      >
        {busy
          ? "Verifying credentials…"
          : verified
            ? "Opening authenticator…"
            : "Enter command center ↗"}
      </button>
      <p className="admin-fineprint">
        An authorized account and an authenticator are required. Contact the
        site owner if you need access or account recovery.
      </p>
    </form>
  );
}
