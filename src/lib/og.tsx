import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { origin } from "@/lib/server/supabase";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";
export const OG_SITE = "bhandara-samiti.vercel.app";

const INK = "#14110d";
const PAPER = "#f2ece1";
const MUTED = "#6b6357";
const BODY = "#3d372e";
const COBALT = "#1b32e0";

let display: ArrayBuffer | null = null;

async function loadFont(file: string): Promise<ArrayBuffer | null> {
  try {
    const data = await readFile(join(process.cwd(), "public/fonts", file));
    return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
  } catch {
    // Not traced into this bundle; fall through to a network copy.
  }
  try {
    const response = await fetch(new URL(`/fonts/${file}`, origin()));
    if (!response.ok) return null;
    return await response.arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * The display face (Anton) is bundled under /public/fonts so a card carries the
 * same headline weight as the site. A failed load falls back to the default sans
 * rather than breaking the image.
 */
async function fonts() {
  display ??= await loadFont("anton.ttf");
  return display
    ? [{ name: "Anton", data: display, weight: 400 as const, style: "normal" as const }]
    : [];
}

export type CardSpec = {
  /** Small label in the top-right block, e.g. the price or "DELHI". */
  badge: string;
  title: string;
  /** One or two short lines under the title. */
  lines?: string[];
  /** Left side of the bottom rule. */
  footer?: string;
};

/**
 * The one card layout used everywhere on the site: brand block, cobalt badge,
 * display title, detail line, then the rule with the promise and the domain.
 */
export function Card({ badge, title, lines = [], footer = "FREE & LOW-COST COMMUNITY MEALS" }: CardSpec) {
  const size = title.length > 42 ? 60 : 82;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: PAPER,
        padding: "64px 72px",
        fontFamily: "Anton, sans-serif",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 46, letterSpacing: -1, color: INK, lineHeight: 1 }}>
            BHANDARA.
          </div>
          <div style={{ fontSize: 19, letterSpacing: 7, color: MUTED, fontFamily: "sans-serif" }}>
            SAMITI / DELHI
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            background: COBALT,
            color: "#f8f4ec",
            padding: "12px 24px",
            fontSize: 24,
            letterSpacing: 2,
            fontFamily: "sans-serif",
          }}
        >
          {badge}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: size, lineHeight: 1.02, color: INK, maxWidth: 1010 }}>
          {title}
        </div>
        {lines.length > 0 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: 28,
              color: BODY,
              fontFamily: "sans-serif",
              maxWidth: 1000,
            }}
          >
            {lines.map((line) => (
              <div key={line} style={{ display: "flex" }}>{line}</div>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: `3px solid ${INK}`,
          paddingTop: 22,
          fontSize: 22,
          letterSpacing: 2,
          color: BODY,
          fontFamily: "sans-serif",
        }}
      >
        <span>{footer}</span>
        <span>{OG_SITE}</span>
      </div>
    </div>
  );
}

/** Renders the shared card with the bundled display face. */
export async function renderCard(card: CardSpec) {
  const loaded = await fonts();
  return new ImageResponse(<Card {...card} />, {
    ...OG_SIZE,
    fonts: loaded.length ? loaded : undefined,
  });
}
