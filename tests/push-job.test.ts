import { beforeEach, afterEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({
  rpc: vi.fn(),
  send: vi.fn(),
  vapid: vi.fn(),
}));
vi.mock("../src/lib/server/supabase", () => ({
  serviceClient: () => ({ rpc: mock.rpc }),
  origin: () => "http://localhost:3000",
}));
vi.mock("web-push", () => ({
  default: { setVapidDetails: mock.vapid, sendNotification: mock.send },
}));
import { POST } from "../src/app/api/jobs/notifications/route";
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("CRON_SECRET", "test-only-secret");
  vi.stubEnv("VAPID_PRIVATE_KEY", "test-only-key");
  vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "test-only-public-key");
  vi.stubEnv("VAPID_SUBJECT", "mailto:test@example.test");
  mock.rpc.mockImplementation(async (name: string) => ({
    data:
      name === "claim_push_jobs"
        ? [
            {
              id: "job",
              title: "Meal",
              slug: "meal-123",
              subscriptions: [
                {
                  endpoint: "https://fcm.googleapis.com/push/test",
                  keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) },
                },
              ],
            },
          ]
        : null,
    error: null,
  }));
  mock.send.mockResolvedValue({});
});
afterEach(() => vi.unstubAllEnvs());
it("rejects unauthorized cron before accessing the queue", async () => {
  expect(
    (
      await POST(
        new Request("http://localhost/api/jobs/notifications", {
          method: "POST",
        }),
      )
    ).status,
  ).toBe(401);
  expect(mock.rpc).not.toHaveBeenCalled();
});
it("delivers only allowed subscriptions and acknowledges the job", async () => {
  const r = await POST(
    new Request("http://localhost/api/jobs/notifications", {
      method: "POST",
      headers: { Authorization: "Bearer test-only-secret" },
    }),
  );
  expect(r.status).toBe(200);
  expect(mock.send).toHaveBeenCalledTimes(1);
  expect(mock.rpc).toHaveBeenCalledWith("finish_push_job", {
    job_id: "job",
    success: true,
  });
});
it("does not mark jobs delivered when every send fails", async () => {
  mock.send.mockRejectedValue({ statusCode: 503 });
  await POST(
    new Request("http://localhost/api/jobs/notifications", {
      method: "POST",
      headers: { Authorization: "Bearer test-only-secret" },
    }),
  );
  expect(mock.send).toHaveBeenCalledTimes(1);
  expect(mock.rpc).toHaveBeenCalledWith("finish_push_job", {
    job_id: "job",
    success: false,
  });
});
it("expires gone subscriptions instead of retrying forever", async () => {
  mock.send.mockRejectedValue({ statusCode: 410 });
  await POST(
    new Request("http://localhost/api/jobs/notifications", {
      method: "POST",
      headers: { Authorization: "Bearer test-only-secret" },
    }),
  );
  expect(mock.rpc).toHaveBeenCalledWith("expire_push", {
    endpoint: "https://fcm.googleapis.com/push/test",
  });
  expect(mock.rpc).toHaveBeenCalledWith("finish_push_job", {
    job_id: "job",
    success: false,
  });
});
