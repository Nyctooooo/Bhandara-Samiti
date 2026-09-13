import type { MetadataRoute } from "next";
import { publicClient } from "@/lib/server/supabase";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.APP_ORIGIN || "http://localhost:3000";
  const base = [
    "",
    "/bhandaras",
    "/regular-places",
    "/about",
    "/join",
    "/contact",
    "/privacy",
    "/terms",
    "/guidelines",
  ].map((p) => ({ url: origin + p }));
  try {
    const { data, error } = await publicClient()
      .from("public_bhandaras")
      .select("slug,updated_at")
      .order("updated_at", { ascending: false })
      .limit(5000);
    if (error) return base;
    return [
      ...base,
      ...(data || []).map((b) => ({
        url: `${origin}/bhandaras/${b.slug}`,
        lastModified: b.updated_at,
      })),
    ];
  } catch {
    return base;
  }
}
