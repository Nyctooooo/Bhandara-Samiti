import "server-only";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
export function configured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
export function origin() {
  return process.env.APP_ORIGIN || "http://localhost:3000";
}
export async function sessionClient() {
  if (!configured()) throw new Error("SERVICE_UNAVAILABLE");
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            /* Server Component: proxy refreshes cookies before rendering. */
          }
        },
      },
    },
  );
}
export function publicClient() {
  if (!configured()) throw new Error("SERVICE_UNAVAILABLE");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (url, init) =>
          fetch(url, { ...init, signal: AbortSignal.timeout(8000) }),
      },
    },
  );
}
export function serviceClient() {
  if (!configured() || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error("SERVICE_UNAVAILABLE");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (url, init) =>
          fetch(url, {
            ...init,
            signal: init?.signal || AbortSignal.timeout(8000),
          }),
      },
    },
  );
}
export const identity = cache(async function identity() {
  if (!configured()) return null;
  const db = await sessionClient();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return null;
  const access = await db.rpc("my_access");
  return {
    db,
    user: data.user,
    access: access.data as {
      admin: boolean;
      moderator: boolean;
      role: "owner" | "moderator" | null;
      adminEligible: boolean;
      adminPassword: boolean;
      sessionActive: boolean;
      contributor: boolean;
    } | null,
  };
});
