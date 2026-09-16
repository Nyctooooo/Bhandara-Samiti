"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Captcha, post } from "./forms";

function normalizeQrCodeDataUri(value: string) {
  const trimmed = value.trim();
  if (!trimmed.startsWith("data:image/svg+xml")) return trimmed;

  const commaIndex = trimmed.indexOf(",");
  if (commaIndex === -1) return trimmed;

  const prefix = trimmed.slice(0, commaIndex).replace(/;utf-8$/i, ";charset=utf-8");
  const payload = trimmed
    .slice(commaIndex + 1)
    .replace(/^[\s\u0000-\u001F\u007F]+|[\s\u0000-\u001F\u007F]+$/g, "");

  const safePayload = payload.includes("<") ? encodeURIComponent(payload) : payload;
  return `${prefix},${safePayload}`;
}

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
export function Logout({ admin = false }: { admin?: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <>
      <button
        className="btn outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await post(admin ? "/api/samiti-hq/auth" : "/api/auth", {
              action: "logout",
            });
            router.push(admin ? "/samiti-hq/login" : "/");
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Signing out…" : "Sign out everywhere"}
      </button>
      <p role="status">{error}</p>
    </>
  );
}
export function MFAForm({ destination = "/samiti-hq" }: { destination?: "/samiti-hq" | "/moderation" }) {
  const [factor, setFactor] = useState(""),
    [qrCode, setQrCode] = useState(""),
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
            setError("");
            try {
              const r = await post("/api/samiti-hq/auth", { action: "mfa-enroll", destination });
              setFactor(r.factorId!);
              setQrCode(r.qrCode || "");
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
            setError("");
            const code = new FormData(e.currentTarget).get("code");
            try {
              const result = await post("/api/samiti-hq/auth", {
                action: "mfa-verify",
                factorId: factor,
                code,
                destination,
              });
              setSecret("");
              setQrCode("");
              router.push(result.next === "/moderation" ? result.next : "/samiti-hq");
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
              {qrCode && (
                <Image
                  unoptimized
                  src={normalizeQrCodeDataUri(qrCode)}
                  alt="Authenticator setup QR code"
                  width={220}
                  height={220}
                />
              )}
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
            {busy
              ? "Verifying…"
              : destination === "/moderation"
                ? "Verify & enter moderation →"
                : "Verify & enter admin →"}
          </button>
        </form>
      )}
      <p role="alert" className={error ? "notice error" : ""}>
        {error}
      </p>
    </div>
  );
}
