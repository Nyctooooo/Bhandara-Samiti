import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV !== "production";
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const mapOrigins = (process.env.NEXT_PUBLIC_MAP_ALLOWED_ORIGINS || "").split(",").map((value) => {
    try { const url = new URL(value.trim()); return url.protocol === "https:" && !url.username && !url.password ? url.origin : ""; } catch { return ""; }
  }).filter(Boolean).join(" ");
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ${mapOrigins} ${supabase} https://challenges.cloudflare.com${dev ? " ws:" : ""}; frame-src https://challenges.cloudflare.com; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';${dev ? "" : " upgrade-insecure-requests;"} `;
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  let response = NextResponse.next({ request: { headers } });
  if (
    supabase &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
    request.cookies.getAll().some((c) => c.name.startsWith("sb-"))
  ) {
    const db = createServerClient(
      supabase,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        cookieOptions: {
          httpOnly: true,
          secure: !dev,
          sameSite: "lax",
          path: "/",
        },
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (list) => {
            list.forEach((c) => request.cookies.set(c.name, c.value));
            headers.set("cookie", request.headers.get("cookie") || "");
            response = NextResponse.next({ request: { headers } });
            list.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options),
            );
          },
        },
      },
    );
    await db.auth.getUser();
  }
  response.headers.set("Content-Security-Policy", csp);
  if (/^\/(samiti-hq|moderation|contributor|alerts|auth|api)/.test(request.nextUrl.pathname)) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|art/|admin-art/|sw.js).*)",
  ],
};
