import { z } from "zod";
import {
  applicationSchema,
  campusSchema,
  listingSchema,
  uuid,
  text,
} from "@/lib/domain";
import { identity } from "@/lib/server/supabase";
import {
  assertOrigin,
  fail,
  HttpError,
  jsonBody,
  rateLimit,
} from "@/lib/server/security";
const schema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("profile"), display_name: text(1, 100) }),
  z.strictObject({ action: z.literal("apply"), payload: applicationSchema }),
  z.strictObject({
    action: z.literal("save"),
    payload: listingSchema,
    id: uuid.optional(),
    version: z.number().int().positive().optional(),
    request_id: uuid.optional(),
  }),
  z.strictObject({
    action: z.literal("submit"),
    id: uuid,
    version: z.number().int().positive(),
  }),
  z.strictObject({ action: z.literal("revise"), id: uuid }),
  z.strictObject({
    action: z.literal("confirm"),
    id: uuid,
    ended: z.boolean(),
  }),
  z.strictObject({
    action: z.literal("moderate"),
    id: uuid,
    version: z.number().int().positive(),
    decision: z.enum([
      "approved",
      "rejected",
      "changes_requested",
      "archived",
      "cancelled",
    ]),
    feedback: text(0, 2000),
    private_note: text(0, 2000),
    confirmed: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("contributor-status"),
    id: uuid,
    status: z.enum(["verified", "suspended", "revoked"]),
    feedback: text(1, 2000),
    confirmed: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("inbox"),
    kind: z.enum(["reports", "messages"]),
    id: uuid,
    status: z.enum([
      "open",
      "reviewing",
      "resolved",
      "dismissed",
      "read",
      "archived",
    ]),
  }),
  z.strictObject({
    action: z.literal("alerts"),
    campus: campusSchema,
    enabled: z.boolean(),
  }),
  z.strictObject({ action: z.literal("read-notifications") }),
  z.strictObject({ action: z.literal("manage-moderator"), id: uuid, enabled: z.boolean(), reason: text(1,2000), confirmed: z.literal(true) }),
    z.strictObject({ action: z.literal("moderator-application"), id: uuid, status: z.enum(["NEW","UNDER_REVIEW","APPROVED","REJECTED"]), owner_note: text(0,4000), confirmed: z.literal(true) }),
  z.strictObject({
    action: z.literal("settings"),
    enabled: z.boolean(),
    auto_verify: z.boolean().optional(),
    confirmed: z.literal(true),
  }),
]);
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const who = await identity();
    if (!who) throw new HttpError(401, "Sign in to continue.");
    const input = schema.parse(await jsonBody(request));
    const admin = [
      "moderate",
      "contributor-status",
      "inbox",
      "settings",
      "manage-moderator",
    ].includes(input.action);
    if (
      admin &&
      !(
        (who.access?.admin || (who.access?.moderator && ["moderate", "contributor-status"].includes(input.action)) || (who.access?.moderator && input.action === "inbox" && input.kind === "reports")) &&
        who.access.adminPassword &&
        who.access.sessionActive
      )
    )
      throw new HttpError(
        403,
        "An active admin password session with TOTP MFA is required.",
      );
    if (
      ["save", "submit", "revise", "confirm"].includes(input.action) &&
      !who.access?.contributor &&
      !(input.action === "confirm" && who.access?.admin)
    )
      throw new HttpError(403, "A verified contributor account is required.");
    await rateLimit(
      `command:${input.action}`,
      who.user.id,
      admin ? 40 : input.action === "apply" ? 3 : 20,
      300,
    );
    let result;
    switch (input.action) {
      case "manage-moderator":
        result = await who.db.rpc("manage_moderator", { target: input.id, enabled: input.enabled, reason: input.reason });
        break;
        case "moderator-application":
          result = await who.db.rpc("review_moderator_application", {
            application_id: input.id,
            new_status: input.status,
            note: input.owner_note,
          });
          break;
      case "profile":
        result = await who.db.rpc("save_profile", {
          display_name: input.display_name,
        });
        break;
      case "apply":
        result = await who.db.rpc("apply_contributor", {
          payload: input.payload,
        });
        break;
      case "save":
        result = await who.db.rpc("save_bhandara", {
          payload: input.payload,
          listing_id: input.id ?? null,
          expected_version: input.version ?? null,
          p_request_id: input.request_id ?? null,
        });
        break;
      case "submit":
        result = await who.db.rpc("submit_bhandara", {
          listing_id: input.id,
          expected_version: input.version,
        });
        break;
      case "revise":
        result = await who.db.rpc("revise_bhandara", { listing_id: input.id });
        break;
      case "confirm":
        result = await who.db.rpc("confirm_serving", {
          listing_id: input.id,
          ended: input.ended,
        });
        break;
      case "moderate":
        result = await who.db.rpc("moderate_bhandara", {
          listing_id: input.id,
          expected_version: input.version,
          decision: input.decision,
          feedback: input.feedback,
          private_note: input.private_note,
        });
        break;
      case "contributor-status":
        result = await who.db.rpc("set_contributor_status", {
          contributor_id: input.id,
          new_status: input.status,
          feedback: input.feedback,
        });
        break;
      case "inbox":
        result = await who.db.rpc("manage_inbox", {
          kind: input.kind,
          item_id: input.id,
          new_status: input.status,
        });
        break;
      case "alerts":
        result = await who.db.rpc("set_alerts", {
          area: input.campus,
          enabled: input.enabled,
        });
        break;
      case "read-notifications":
        result = await who.db.rpc("read_notifications");
        break;
      case "settings": {
        result = await who.db.rpc("set_submissions", {
          enabled: input.enabled,
        });
        if (!result.error && typeof input.auto_verify === "boolean") {
          result = await who.db.rpc("set_auto_verify", {
            enabled: input.auto_verify,
          });
        }
        break;
      }
    }
    if (result.error) {
      if (result.error.code === "42501")
        throw new HttpError(
          403,
          "You don’t have permission to change this item.",
        );
      if (result.error.code === "23505")
        throw new HttpError(
          409,
          "This request already exists. Refresh to see its status.",
        );
      if (result.error.code === "40001")
        throw new HttpError(
          409,
          "This item has changed or expired. Refresh before trying again.",
        );
      throw new HttpError(
        422,
        "This change could not be saved. Check the details and current status.",
      );
    }
    return Response.json({
      ok: true,
      id: typeof result.data === "string" ? result.data : undefined,
    });
  } catch (error) {
    return fail(error);
  }
}
