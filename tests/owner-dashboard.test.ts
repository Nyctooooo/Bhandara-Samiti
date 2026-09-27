import { expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn() }));
vi.mock("../src/lib/server/guards", () => ({ requireAdmin: mocks.requireAdmin }));

import Admin from "../src/app/samiti-hq/(console)/page";

it("shows owner-only moderator application counts and links to the review queue", async () => {
  const db = {
    from(table: string) {
      return {
        filter: "",
        select() { return this; },
        eq() { this.filter = "eq"; return this; },
        in() { this.filter = "in"; return this; },
        order() { return this; },
        limit() { return Promise.resolve({ data: [], error: null }); },
        then(resolve: (value: unknown) => void) {
          resolve({ count: table === "moderator_applications" ? this.filter === "in" ? 2 : 3 : 0, error: null });
        },
      };
    },
    rpc() { return Promise.resolve({ data: { queued: 0, delivered: 0 }, error: null }); },
  };
  mocks.requireAdmin.mockResolvedValue({ db });
  const element = await Admin();
  const applications = element.props.stats.find((stat: { label: string }) => stat.label === "Moderator applications");
  expect(applications).toMatchObject({ value: 2, href: "/samiti-hq/moderator-applications" });
  expect(applications.note).toContain("3 total applications");
  expect(mocks.requireAdmin).toHaveBeenCalledOnce();
});
