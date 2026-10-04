import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireModerator: vi.fn(), requireAdmin: vi.fn() }));
vi.mock("../src/lib/server/guards", () => mocks);
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { ReviewQueue, StaffReview } from "../src/components/staff-review";

beforeEach(() => vi.resetAllMocks());

function database(rows: Record<string, unknown>[] = []) {
  return {
    rpc() { return Promise.resolve({ data: [], error: null }); },
    from(table: string) {
      return {
        ranged: false,
        select() { return this; },
        order() { return this; },
        range() { this.ranged = true; return this; },
        eq() { return this; },
        in() { return this; },
        gte() { return this; },
        then(resolve: (value: unknown) => void) {
          resolve({ data: this.ranged && table === "bhandaras" ? rows : [], count: 0, error: null });
        },
      };
    },
  };
}

it("renders a compact, art-free moderator empty queue and usable filters", async () => {
  mocks.requireModerator.mockResolvedValue({ db: database() });
  const html = renderToStaticMarkup(await ReviewQueue({
    section: "bhandaras", searchParams: Promise.resolve({}), moderation: true, dashboard: true,
  }));
  expect(html).toContain("KEEP THE FEED ACCURATE.");
  expect(html).toContain("ALL CLEAR.");
  expect(html).toContain("Filter queue");
  expect(html).not.toContain("admin-art");
  expect(html).not.toContain("<img");
  expect(mocks.requireAdmin).not.toHaveBeenCalled();
});

it("keeps the review action and status filters on a populated moderator queue", async () => {
  mocks.requireModerator.mockResolvedValue({ db: database([{ id: "11111111-1111-4111-8111-111111111111", title: "Lunch", venue: "Hall", locality: "Delhi", city: "Delhi", contributor_id: "22222222-2222-4222-8222-222222222222", recurring: true, serving_start_time: "12:00", serving_end_time: "15:00", status: "pending", created_at: "2030-09-17T00:00:00Z", updated_at: "2030-09-17T00:00:00Z" }]) });
  const html = renderToStaticMarkup(await ReviewQueue({
    section: "bhandaras", searchParams: Promise.resolve({ status: "pending" }), moderation: true,
  }));
  expect(html).toContain("/moderation/bhandaras/11111111-1111-4111-8111-111111111111");
  expect(html).toContain("Review");
  expect(html).toContain("Regular");
  expect(html).not.toContain("admin-art");
});

it("requires an explicit Archive or Cancel decision on an approved listing", async () => {
  const item = {
    id: "11111111-1111-4111-8111-111111111111", contributor_id: "22222222-2222-4222-8222-222222222222",
    status: "approved", version: 4, title: "Community lunch", description: "Free community lunch for everyone.",
    venue: "Community hall", address: "Community hall, Delhi", locality: "Central Delhi", city: "Delhi", state: "Delhi",
    postal_code: "110001", recurring: true, weekdays: [0], serving_start_time: "12:00", serving_end_time: "15:00",
    recurrence_starts_on: null, recurrence_ends_on: null, food: "Vegetarian lunch", access_info: "Everyone welcome",
    confirmed_at: null, serving_ended_at: null, updated_at: "2030-09-17T00:00:00Z",
  };
  mocks.requireModerator.mockResolvedValue({ db: {
    rpc: () => Promise.resolve({ data: [], error: null }),
    from(table: string) {
      return {
        select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; },
        maybeSingle() { return Promise.resolve({ data: table === "bhandaras" ? item : { organization: "Samiti", trust: "verified" }, error: null }); },
        then(resolve: (value: unknown) => void) { resolve({ data: [], error: null }); },
      };
    },
  } });
  const html = await new Response(await renderToReadableStream(await StaffReview({
    params: Promise.resolve({ section: "bhandaras", id: item.id }), moderation: true,
  }))).text();
  expect(html).toMatch(/<select[^>]*name="decision"[^>]*required=""/);
  expect(html).toContain('<option value="" selected="">Choose an action…</option>');
  expect(html).toContain('<option value="archived">Archive</option>');
  expect(html).toContain('<option value="cancelled">Cancel event</option>');
  const source = readFileSync("src/components/staff-review.tsx", "utf8");
  expect(source).toContain('key={`${item.id}:${item.status}:${item.version}`}');
});

it("keeps the real moderator empty-state markup compact at five viewport widths", async () => {
  mocks.requireModerator.mockResolvedValue({ db: database() });
  const markup = renderToStaticMarkup(await ReviewQueue({ section: "bhandaras", searchParams: Promise.resolve({}), moderation: true, dashboard: true }));
  const css = readFileSync("src/app/moderation/moderation.css", "utf8");
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.setContent(`<html lang="en"><head><title>Moderation preview</title><style>*{box-sizing:border-box}body{margin:0;font-family:sans-serif}.stack,.stack-sm{display:grid;gap:12px}.field{display:grid;gap:6px}${css}</style></head><body><main class="moderation-desk">${markup}</main></body></html>`);
    for (const width of [1440, 1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, empty: document.querySelector(".moderation-empty")?.getBoundingClientRect().height }));
      expect(dimensions.scroll).toBeLessThanOrEqual(width);
      expect(dimensions.empty).toBeLessThan(300);
    }
    mocks.requireModerator.mockResolvedValue({ db: database([{ id: "11111111-1111-4111-8111-111111111111", title: "Lunch", venue: "Hall", locality: "Delhi", city: "Delhi", contributor_id: "22222222-2222-4222-8222-222222222222", recurring: true, serving_start_time: "12:00", serving_end_time: "15:00", status: "pending", created_at: "2030-09-17T00:00:00Z", updated_at: "2030-09-17T00:00:00Z" }]) });
    const populated = renderToStaticMarkup(await ReviewQueue({ section: "bhandaras", searchParams: Promise.resolve({ status: "pending" }), moderation: true }));
    await page.setContent(`<html lang="en"><head><title>Moderation preview</title><style>*{box-sizing:border-box}body{margin:0;font-family:sans-serif}.stack,.stack-sm{display:grid;gap:12px}.field{display:grid;gap:6px}${css}</style></head><body><main class="moderation-desk">${populated}</main></body></html>`);
    for (const width of [1440, 1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await page.getByRole("link", { name: /Review/ }).isVisible()).toBe(true);
    }
    const accessibility = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(accessibility.violations).toEqual([]);
  } finally {
    await browser.close();
  }
}, 20000);
