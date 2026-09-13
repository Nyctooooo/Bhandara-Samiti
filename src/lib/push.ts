import { z } from "zod";
const endpoint = z
  .url()
  .max(2048)
  .refine((value) => {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      [
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
        "web.push.apple.com",
      ].includes(u.hostname)
    );
  }, "Unsupported push service.");
export const pushSchema = z.strictObject({
  endpoint,
  expirationTime: z.number().nullable().optional(),
  keys: z.strictObject({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{80,200}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/),
  }),
});
export const pushCommandSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("subscribe"), subscription: pushSchema }),
  z.strictObject({ action: z.literal("unsubscribe"), endpoint }),
]);
