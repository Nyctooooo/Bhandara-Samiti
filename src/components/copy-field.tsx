"use client";
import { useState } from "react";

export function CopyField({
  value,
  label = "Confirmation link",
}: {
  value: string;
  label?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <div className="copy-field">
      <label className="sr-only" htmlFor="confirm-link-value">
        {label}
      </label>
      <input
        id="confirm-link-value"
        readOnly
        value={value}
        onFocus={(event) => event.currentTarget.select()}
      />
      <button
        type="button"
        className="btn outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setState("copied");
          } catch {
            setState("failed");
          }
        }}
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Select and copy" : "Copy"}
      </button>
    </div>
  );
}
