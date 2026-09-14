export const adminConfig = {
  displayName: "Nycto",
  punchline: "PRETTY INTERFACE. RUTHLESS MODERATION.",
  alternatePunchlines: [
    "NYCTO, THIS IS THE COMMAND CENTER.",
    "YOUR CITY. YOUR QUEUE. YOUR RULES.",
    "CUTE CHAOS OUTSIDE. ABSOLUTE CONTROL IN HERE.",
    "YOU DON'T JUST MANAGE THE TABLE — YOU CONTROL THE WHOLE KITCHEN.",
  ],
  // Original adult 3D anime fashion art, optimized locally with alpha.
  // Null retains the sculpture fallback; vector source art is kept for reference.
  art: {
    hero: "/admin-art/admin-hero.webp",
    approvals: "/admin-art/admin-approvals.webp",
    security: "/admin-art/admin-security.webp",
    messages: "/admin-art/admin-messages.webp",
    empty: "/admin-art/admin-empty.webp",
  } as Record<
    "hero" | "approvals" | "security" | "messages" | "empty",
    string | null
  >,
};
