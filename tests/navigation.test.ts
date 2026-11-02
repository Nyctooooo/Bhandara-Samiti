import { describe, expect, it } from "vitest";
import { isStaleChunkError } from "../src/lib/navigation";

describe("stale deployment detection", () => {
  it("recognises the chunk failures a replaced deploy produces", () => {
    for (const message of [
      "ChunkLoadError: Loading chunk 3794 failed.",
      "Failed to load chunk /_next/static/chunks/3794-ca78264ce1436c27.js",
      "Importing a module script failed.",
      "error loading dynamically imported module",
      "Loading CSS chunk 42 failed.",
    ]) {
      expect(isStaleChunkError(new Error(message))).toBe(true);
    }
  });

  it("uses the error name when the message is empty", () => {
    const error = new Error("");
    error.name = "ChunkLoadError";
    expect(isStaleChunkError(error)).toBe(true);
  });

  it("leaves ordinary application errors alone", () => {
    for (const error of [
      new Error("Cannot read properties of undefined"),
      new Error("This page could not be found"),
      "TypeError: x is not a function",
      null,
      undefined,
    ]) {
      expect(isStaleChunkError(error)).toBe(false);
    }
  });
});
