import "server-only";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, normalizeLocale, type Locale } from "../messages";

/**
 * Reads the chosen interface language. Falls back to English when there is no
 * request scope (tests, scripts) or storage is unavailable.
 */
export async function getLocale(): Promise<Locale> {
  try {
    const jar = await cookies();
    return normalizeLocale(jar.get(LOCALE_COOKIE)?.value);
  } catch {
    return "en";
  }
}
