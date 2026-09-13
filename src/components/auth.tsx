"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Captcha, post } from "./forms";
export function SignInForm({ nonce, next }: { nonce: string; next: string }) {
  const [email, setEmail] = useState(""),
    [sent, setSent] = useState(false),
    [token, setToken] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [captchaVersion, setCaptchaVersion] = useState(0);
  const router = useRouter();
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const data = new FormData(e.currentTarget);
        try {
          await post(
            "/api/auth",
            sent
              ? { action: "verify", email, code: data.get("code") }
              : { action: "login", email, token },
          );
          if (sent) {
            router.push(next);
            router.refresh();
          } else setSent(true);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Please try again.");
          if (!sent) {
            setToken("");
            setCaptchaVersion((v) => v + 1);
          }
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">
        Email address
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          maxLength={254}
          readOnly={sent}
        />
      </label>
      {sent ? (
        <>
          <p className="notice">Check your inbox for your sign-in code.</p>
          <label className="field">
            Email code
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,8}"
              minLength={6}
              maxLength={8}
              required
              autoFocus
            />
          </label>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setSent(false);
              setToken("");
            }}
          >
            Use another email or request a new code
          </button>
        </>
      ) : (
        <Captcha
          key={captchaVersion}
          action="login"
          nonce={nonce}
          onToken={setToken}
        />
      )}
      <p role="alert" className={error ? "notice error" : ""}>
        {error}
      </p>
      <button className="btn" disabled={busy || (!sent && !token)}>
        {busy
          ? "Please wait…"
          : sent
            ? "Verify & continue →"
            : "Email me a code →"}
      </button>
      <p className="muted text-sm">
        No password to remember. Never share your sign-in code.
      </p>
    </form>
  );
}
export function Logout() {
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <>
      <button
        className="btn outline"
        onClick={async () => {
          try {
            await post("/api/auth", { action: "logout" });
            router.push("/");
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Please try again.");
          }
        }}
      >
        Sign out everywhere
      </button>
      <p role="status">{error}</p>
    </>
  );
}
export function MFAForm() {
  const [factor, setFactor] = useState(""),
    [secret, setSecret] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <div className="stack">
      {!factor ? (
        <button
          className="btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await post("/api/auth", { action: "mfa-enroll" });
              setFactor(r.factorId!);
              setSecret(r.secret || "");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Opening…" : "Set up / open authenticator →"}
        </button>
      ) : (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const code = new FormData(e.currentTarget).get("code");
            try {
              await post("/api/auth", {
                action: "mfa-verify",
                factorId: factor,
                code,
              });
              setSecret("");
              router.push("/admin");
              router.refresh();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {secret && (
            <div className="notice">
              <p>
                Add this setup key to your authenticator as a time-based code.
                Keep it private.
              </p>
              <code className="break-all">{secret}</code>
            </div>
          )}
          <label className="field">
            Authenticator code
            <input
              name="code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
            />
          </label>
          <button className="btn" disabled={busy}>
            {busy ? "Verifying…" : "Verify & enter admin →"}
          </button>
        </form>
      )}
      <p role="alert" className={error ? "notice error" : ""}>
        {error}
      </p>
    </div>
  );
}
