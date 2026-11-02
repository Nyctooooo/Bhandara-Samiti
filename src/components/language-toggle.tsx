"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/lib/messages";

export function LanguageToggle({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div
      className="lang-toggle"
      role="group"
      aria-label="Language / भाषा"
      data-pending={pending || undefined}
    >
      {LOCALES.map((option) => (
        <button
          key={option.id}
          type="button"
          lang={option.id === "hi" ? "hi" : "en"}
          aria-pressed={locale === option.id}
          aria-label={option.name}
          title={option.name}
          onClick={() => {
            document.cookie = `${LOCALE_COOKIE}=${option.id}; path=/; max-age=31536000; samesite=lax`;
            startTransition(() => router.refresh());
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
