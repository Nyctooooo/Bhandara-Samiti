import "server-only";
export type EvidenceReview = { state: "not_configured" | "checked"; risk: "low" | "review" | "high"; reasons: string[] };
export interface ImageReviewProvider {
  review(normalizedImage: Uint8Array, signal: AbortSignal): Promise<EvidenceReview>;
}
export interface CorroborationProvider {
  review(claim: { institution: string; address: string; reference?: string }, signal: AbortSignal): Promise<{ state: "not_checked" | "strong" | "partial" | "weak" | "conflicting"; sources: { url: string; summary: string }[] }>;
}
export interface GeocodingProvider {
  search(address: string, signal: AbortSignal): Promise<{ label: string; latitude: number; longitude: number }[]>;
}
// No provider is selected implicitly. Future adapters require explicit configuration,
// bounded requests, URL validation and a privacy review before sending private images.
export const imageReviewProvider: ImageReviewProvider = {
  async review() { return { state: "not_configured", risk: "review", reasons: ["Automated image verification not configured"] }; },
};
export const corroborationProvider: CorroborationProvider = {
  async review() { return { state: "not_checked", sources: [] }; },
};
export const geocodingProvider: GeocodingProvider | null = null;
