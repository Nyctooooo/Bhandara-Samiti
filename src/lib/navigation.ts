const CHUNK_FAILURE = [
  /ChunkLoadError/i,
  /Loading chunk [\w.-]+ failed/i,
  /Failed to load chunk/i,
  /Importing a module script failed/i,
  /Loading CSS chunk/i,
  /error loading dynamically imported module/i,
];

/**
 * A deploy replaces the client chunks, so a tab opened before it can request a
 * file that no longer exists. That surfaces as a chunk load failure and, if it
 * is not handled, makes every subsequent click fall back to a full page load.
 */
export function isStaleChunkError(error: unknown) {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error ?? "");
  return CHUNK_FAILURE.some((pattern) => pattern.test(message));
}
