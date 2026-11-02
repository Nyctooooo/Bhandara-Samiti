import { describe, expect, it } from "vitest";
import {
  confirmUrl,
  isConfirmResponse,
  isConfirmToken,
  readConfirmTarget,
} from "../src/lib/confirm";

describe("serving confirmation links", () => {
  const token = "0f8fad5b-d9cb-469f-a165-70867728950e";

  it("accepts a uuid token and rejects anything else", () => {
    expect(isConfirmToken(token)).toBe(true);
    expect(isConfirmToken(token.toUpperCase())).toBe(true);
    expect(isConfirmToken("not-a-token")).toBe(false);
    expect(isConfirmToken("'; drop table bhandaras; --")).toBe(false);
    expect(isConfirmToken("")).toBe(false);
  });

  it("only accepts the two answers the form can send", () => {
    expect(isConfirmResponse("serving")).toBe(true);
    expect(isConfirmResponse("not_serving")).toBe(true);
    expect(isConfirmResponse("yes")).toBe(false);
    expect(isConfirmResponse(null)).toBe(false);
    expect(isConfirmResponse(1)).toBe(false);
  });

  it("builds the host link without doubling the slash", () => {
    expect(confirmUrl("https://example.test", token)).toBe(
      `https://example.test/confirm/${token}`,
    );
    expect(confirmUrl("https://example.test/", token)).toBe(
      `https://example.test/confirm/${token}`,
    );
  });

  it("reads an open target", () => {
    expect(
      readConfirmTarget({
        state: "open",
        title: "Atal Canteen",
        venue: "A-2 Block",
        locality: "Moti Nagar",
        slug: "atal-canteen",
        confirmed_at: null,
      }),
    ).toEqual({
      state: "open",
      title: "Atal Canteen",
      venue: "A-2 Block",
      locality: "Moti Nagar",
      slug: "atal-canteen",
      confirmedAt: null,
    });
  });

  it("reads the closed states", () => {
    expect(readConfirmTarget({ state: "expired" })).toEqual({ state: "expired" });
    expect(readConfirmTarget({ state: "closed" })).toEqual({ state: "closed" });
    expect(readConfirmTarget({ state: "used", response: "serving" })).toEqual({
      state: "used",
      response: "serving",
    });
    expect(readConfirmTarget({ state: "used", response: "nonsense" })).toEqual({
      state: "used",
      response: null,
    });
  });

  it("treats anything unexpected as unknown rather than throwing", () => {
    expect(readConfirmTarget(null)).toEqual({ state: "unknown" });
    expect(readConfirmTarget("open")).toEqual({ state: "unknown" });
    expect(readConfirmTarget({ state: "open" })).toEqual({ state: "unknown" });
    expect(readConfirmTarget({})).toEqual({ state: "unknown" });
  });
});
