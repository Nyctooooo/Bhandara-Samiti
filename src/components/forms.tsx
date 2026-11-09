"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { translate, type Locale } from "@/lib/messages";

/** Interface copy for client-only messages (verify widget, network failures). */
function uiLocale(): Locale {
  return typeof document !== "undefined" && document.documentElement.lang === "hi"
    ? "hi"
    : "en";
}
function ui(text: string): string {
  return translate(uiLocale(), text);
}
export type FieldSpec = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  options?: [string, string][];
  value?: string;
  help?: string;
  wide?: boolean;
};
type ApiResult = {
  next?: string;
  ok?: boolean;
  error?: string;
  fields?: Record<string, string>;
  id?: string;
  factorId?: string;
  qrCode?: string;
  secret?: string;
};
export async function post(url: string, body: unknown): Promise<ApiResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });  let result: ApiResult;
  try {
    result = await response.json();
  } catch {
    throw new Error(ui("The service did not respond. Please try again."));
  }
  if (!response.ok)
    throw Object.assign(new Error(result.error || ui("Please try again.")), {
      fields: result.fields,
    });
  return result;
}
export function focusFormError(form: HTMLFormElement, errors: Record<string, string>) {
  requestAnimationFrame(() => {
    const field = Array.from(form.elements).find((element) => element instanceof HTMLElement && Object.hasOwn(errors, element.getAttribute("name") || ""));
    if (field instanceof HTMLElement) { field.focus({ preventScroll: true }); field.scrollIntoView({ block: "center", behavior: "auto" }); }
  });
}
type TurnstileAPI = {
  render: (node: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileAPI;
  }
}
export function Captcha({
  action,
  nonce,
  onToken,
}: {
  action: string;
  nonce: string;
  onToken: (s: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!ready || !ref.current || !window.turnstile || !key) return;
    const id = window.turnstile.render(ref.current, {
      sitekey: key,
      action,
      callback: (token: string) => {
        setVerificationError("");
        onToken(token);
      },
      "expired-callback": () => {
        onToken("");
        setVerificationError(ui("Verification expired. Complete the check again."));
      },
      "error-callback": () => {
        onToken("");
        setVerificationError(
          ui("Verification could not load. Check your connection or reload to try again."),
        );
      },
      size: "flexible",
    });
    return () => window.turnstile?.remove(id);
  }, [ready, key, action, onToken]);
  return key ? (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        nonce={nonce}
        onReady={() => setReady(true)}
        onError={() => {
          onToken("");
          setVerificationError(
            ui("Verification could not load. Check your connection or reload to try again."),
          );
        }}
      />
      <div ref={ref} />
      {verificationError && (
        <p className="notice error" role="status">
          {verificationError}
        </p>
      )}
    </>
  ) : (
    <p className="notice info">
      This form will open once verification is connected.
    </p>
  );
}
export function Fields({
  fields,
  errors = {},
}: {
  fields: FieldSpec[];
  errors?: Record<string, string>;
}) {
  return (
    <div className="form-grid">
      {fields.map((f) =>
        f.type === "hidden" ? (
          <input key={f.name} type="hidden" name={f.name} value={f.value} />
        ) : (
          <label key={f.name} className={`field ${f.wide ? "wide" : ""}`}>
            <span>
              {f.label}
              {f.required !== false ? " *" : ""}
            </span>
            {f.options ? (
              <select
                name={f.name}
                defaultValue={f.value}
                required={f.required !== false}
                aria-invalid={Boolean(errors[f.name])}
                aria-describedby={`${f.name}-help ${errors[f.name] ? `${f.name}-error` : ""}`}
              >
                {f.options.map(([v, l]) => (
                  <option value={v} key={v}>
                    {l}
                  </option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea
                name={f.name}
                defaultValue={f.value}
                required={f.required !== false}
                minLength={f.minLength}
                maxLength={f.maxLength}
                aria-invalid={Boolean(errors[f.name])}
                aria-describedby={`${f.name}-help ${errors[f.name] ? `${f.name}-error` : ""}`}
              />
            ) : (
              <input
                type={f.type || "text"}
                name={f.name}
                defaultValue={f.value}
                required={f.required !== false}
                minLength={f.minLength}
                maxLength={f.maxLength}
                aria-invalid={Boolean(errors[f.name])}
                aria-describedby={`${f.name}-help ${errors[f.name] ? `${f.name}-error` : ""}`}
                autoComplete={
                  f.type === "email"
                    ? "email"
                    : f.type === "tel"
                      ? "tel"
                      : undefined
                }
              />
            )}
            <small id={`${f.name}-help`}>{f.help}</small>
            {errors[f.name] && (
              <span id={`${f.name}-error`} className="field-error">
                {errors[f.name]}
              </span>
            )}
          </label>
        ),
      )}
    </div>
  );
}
export function ApiForm({
  fields,
  url = "/api/command",
  action,
  extra = {},
  nested = false,
  publicKind,
  nonce = "",
  label = "Save changes â†’",
  success = "Saved successfully.",
  redirectTo,
  confirmation,
}: {
  fields: FieldSpec[];
  url?: string;
  action?: string;
  extra?: Record<string, unknown>;
  nested?: boolean;
  publicKind?: string;
  nonce?: string;
  label?: string;
  success?: string;
  redirectTo?: string;
  confirmation?: string;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [token, setToken] = useState(""),
    [captchaVersion, setCaptchaVersion] = useState(0);
  const requestId = useRef<string | null>(null);
  const router = useRouter();
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        setMessage("");
        setErrors({});
        const data = new FormData(e.currentTarget);
        const values = Object.fromEntries(fields.map(({ name }) => [name, data.get(name) ?? ""]));
        const confirmed = data.get("confirmed") === "on";
        delete values.confirmed;
        const body = publicKind
          ? { payload: values, token, website: String(data.get("website") ?? "") }
          : {
              action,
              ...(nested ? { payload: values } : values),
              ...extra,
              ...(confirmation ? { confirmed } : {}),
              ...(action === "save"
                ? {
                    request_id: (requestId.current ??= crypto.randomUUID()),
                  }
                : {}),
            };
        try {
          const result = await post(url, body);
          setMessage(success);
          if (redirectTo) {
            router.push(redirectTo.replace(":id", result.id ?? ""));
          }
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : ui("Please try again."));
          const fieldErrors =
            (err as { fields?: Record<string, string> }).fields || {};
          setErrors(
            Object.fromEntries(
              Object.entries(fieldErrors).map(([k, v]) => [
                k.replace(/^payload\./, ""),
                v,
              ]),
            ),
          );
        } finally {
          setBusy(false);
          if (publicKind) {
            setToken("");
            setCaptchaVersion((v) => v + 1);
          }
        }
      }}
    >
      <Fields fields={fields} errors={errors} />
      {confirmation && (
        <label className="checkbox-row">
          <input type="checkbox" name="confirmed" required />
          {confirmation}
        </label>
      )}
      {publicKind && (
        <Captcha
          key={captchaVersion}
          action={publicKind}
          nonce={nonce}
          onToken={setToken}
        />
      )}
      <div aria-live="polite">
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        {message && <p className="notice">{message}</p>}
      </div>
      <button className="btn" disabled={busy || (!!publicKind && !token)}>
        {busy ? "Savingâ€¦" : label}
      </button>
    </form>
  );
}
export function CommandButton({
  body,
  children,
  redirectTo,
  className = "btn outline",
}: {
  body: Record<string, unknown>;
  children: React.ReactNode;
  redirectTo?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <div className="stack-sm">
      <button
        className={className}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await post("/api/command", body);
            setMessage("Saved.");
            if (redirectTo) router.push(redirectTo.replace(":id", r.id ?? ""));
            router.refresh();
          } catch (err) {
            setMessage(
              err instanceof Error ? err.message : ui("Please try again."),
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Savingâ€¦" : children}
      </button>
      <p role="status" className="text-sm">
        {message}
      </p>
    </div>
  );
}
