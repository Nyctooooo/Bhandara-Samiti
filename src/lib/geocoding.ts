export type EvidenceReview = { state: "not_configured" | "checked"; risk: "low" | "review" | "high"; reasons: string[] };
export interface ImageReviewProvider {
  review(normalizedImage: Uint8Array, signal: AbortSignal): Promise<EvidenceReview>;
}
export interface CorroborationProvider {
  review(claim: { institution: string; address: string; reference?: string }, signal: AbortSignal): Promise<{ state: "not_checked" | "strong" | "partial" | "weak" | "conflicting"; sources: { url: string; summary: string }[] }>;
}
export type NormalizedGeocodeResult = {
  label: string;
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  addressLine?: string;
  city?: string;
  locality?: string;
  district?: string;
  state?: string;
  postcode?: string;
  country?: string;
  countryCode?: string;
  resultType?: string;
  matchType?: string;
  confidenceCityLevel?: number;
  confidenceStreetLevel?: number;
  confidenceBuildingLevel?: number;
  provider: string;
  providerId?: string;
  confidence?: number;
};

export interface GeocodingProvider {
  search(address: string, signal?: AbortSignal): Promise<NormalizedGeocodeResult[]>;
  reverse?(latitude: number, longitude: number, signal?: AbortSignal): Promise<NormalizedGeocodeResult | null>;
}

function normalizeCoordinate(value: unknown) {
  if (typeof value === "string") {
    const cleaned = value.trim();
    if (!cleaned) return null;
    const numeric = Number(cleaned);
    if (!Number.isFinite(numeric)) return null;
    return numeric;
  }
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

function validateCoordinate(value: number | null, axis: "latitude" | "longitude") {
  if (value === null) return false;
  if (axis === "latitude") return value >= -90 && value <= 90;
  return value >= -180 && value <= 180;
}

function createBaseResult(label: string, latitude: number, longitude: number, provider: string, extras: Partial<NormalizedGeocodeResult> = {}): NormalizedGeocodeResult | null {
  if (!validateCoordinate(latitude, "latitude") || !validateCoordinate(longitude, "longitude")) return null;
  return {
    label,
    latitude,
    longitude,
    provider,
    ...extras,
  };
}

function readGeoapifyDetails(feature: Record<string, unknown>, fallbackLabel: string, provider: string): NormalizedGeocodeResult | null {
  const properties = (feature.properties ?? {}) as Record<string, unknown>;
  const rank = properties.rank && typeof properties.rank === "object" ? properties.rank as Record<string, unknown> : {};
  const geometry = (feature.geometry ?? {}) as Record<string, unknown>;
  const coords = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
  const longitude = normalizeCoordinate(coords[0]);
  const latitude = normalizeCoordinate(coords[1]);
  const formattedAddress = typeof properties.formatted === "string" ? properties.formatted : undefined;
  const label = typeof properties.name === "string" ? properties.name : formattedAddress ?? fallbackLabel;
  const result = createBaseResult(
    label,
    latitude ?? Number(properties.lat),
    longitude ?? Number(properties.lon),
    provider,
    {
      formattedAddress,
      addressLine: typeof properties.address_line1 === "string" ? properties.address_line1 : undefined,
      city: typeof properties.city === "string" ? properties.city : (typeof properties.locality === "string" ? properties.locality : undefined),
      locality: typeof properties.locality === "string" ? properties.locality : undefined,
      district: typeof properties.county === "string" ? properties.county : undefined,
      state: typeof properties.state === "string" ? properties.state : undefined,
      postcode: typeof properties.postcode === "string" ? properties.postcode : undefined,
      country: typeof properties.country === "string" ? properties.country : undefined,
      countryCode: typeof properties.country_code === "string" ? properties.country_code : undefined,
      resultType: typeof properties.result_type === "string" ? properties.result_type : undefined,
      matchType: typeof rank.match_type === "string" ? rank.match_type : undefined,
      confidenceCityLevel: typeof rank.confidence_city_level === "number" ? rank.confidence_city_level : undefined,
      confidenceStreetLevel: typeof rank.confidence_street_level === "number" ? rank.confidence_street_level : undefined,
      confidenceBuildingLevel: typeof rank.confidence_building_level === "number" ? rank.confidence_building_level : undefined,
      providerId: typeof feature.place_id === "string" ? feature.place_id : (typeof properties.place_id === "string" ? properties.place_id : undefined),
      confidence: typeof rank.confidence === "number" ? rank.confidence : undefined,
    },
  );
  return result;
}

export function createGeocodingProvider(env: Record<string, string | undefined> = process.env, options: { geoapifyFilter?: string } = {}): GeocodingProvider | null {
  const providerName = env.GEOCODING_PROVIDER?.trim().toLowerCase();
  const mapboxKey = env.MAPBOX_GEOCODING_API_KEY;
  const geoapifyKey = env.GEOAPIFY_API_KEY;

  if (providerName === "geoapify") {
    if (!geoapifyKey) return null;

    return {
      async search(address: string, signal?: AbortSignal) {
        const text = address.trim();
        if (!text) return [];
        const url = new URL("https://api.geoapify.com/v1/geocode/search");
        url.searchParams.set("text", text);
        url.searchParams.set("apiKey", geoapifyKey);
        url.searchParams.set("limit", "5");
        url.searchParams.set("lang", "en");
        if (options.geoapifyFilter) url.searchParams.set("filter", options.geoapifyFilter);

        const response = await fetch(url, { signal });
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) throw new Error("Geocoding provider rejected the request.");
          const error = new Error("Geocoding provider request failed.") as Error & { transient?: boolean };
          error.transient = response.status === 429 || response.status >= 500;
          throw error;
        }

        const json = (await response.json()) as { features?: Array<Record<string, unknown>> };
        return (json.features ?? []).flatMap((feature) => {
          const properties = (feature as Record<string, unknown>).properties as Record<string, unknown> | undefined;
          const fallbackLabel = typeof properties?.formatted === "string" ? String(properties.formatted) : address;
          const result = readGeoapifyDetails(feature as Record<string, unknown>, fallbackLabel, "geoapify");
          return result ? [result] : [];
        });
      },
      async reverse(latitude: number, longitude: number, signal?: AbortSignal) {
        const lat = normalizeCoordinate(latitude);
        const lon = normalizeCoordinate(longitude);
        if (lat === null || lon === null || !validateCoordinate(lat, "latitude") || !validateCoordinate(lon, "longitude")) {
          return null;
        }
        const url = new URL("https://api.geoapify.com/v1/geocode/reverse");
        url.searchParams.set("lat", String(lat));
        url.searchParams.set("lon", String(lon));
        url.searchParams.set("apiKey", geoapifyKey);
        url.searchParams.set("limit", "1");
        url.searchParams.set("lang", "en");

        const response = await fetch(url, { signal });
        if (!response.ok) return null;
        const json = (await response.json()) as { features?: Array<Record<string, unknown>> };
        const feature = json.features?.[0];
        if (!feature) return null;
        const fallbackLabel = `Location ${lat}, ${lon}`;
        return readGeoapifyDetails(feature as Record<string, unknown>, fallbackLabel, "geoapify");
      },
    };
  }

  if (providerName === "mapbox" && mapboxKey) {
    return {
      async search(address: string, signal?: AbortSignal) {
        const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json`);
        url.searchParams.set("access_token", mapboxKey);
        url.searchParams.set("country", "in");
        url.searchParams.set("limit", "5");
        url.searchParams.set("types", "address,poi,place,neighborhood,locality");
        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error(`Geocoding request failed: ${response.status}`);
        const json = (await response.json()) as { features?: Array<{ place_name?: string; center?: [number, number] }> };
        return (json.features ?? []).flatMap((feature) => {
          const center = feature.center;
          const latitude = normalizeCoordinate(center?.[1]);
          const longitude = normalizeCoordinate(center?.[0]);
          if (!center || center.length < 2 || latitude === null || longitude === null || !validateCoordinate(latitude, "latitude") || !validateCoordinate(longitude, "longitude")) return [];
          return [{ label: feature.place_name ?? address, latitude, longitude, provider: "mapbox" }];
        });
      },
      async reverse(latitude: number, longitude: number, signal?: AbortSignal) {
        const lat = normalizeCoordinate(latitude);
        const lon = normalizeCoordinate(longitude);
        if (lat === null || lon === null || !validateCoordinate(lat, "latitude") || !validateCoordinate(lon, "longitude")) return null;
        const url = new URL("https://api.mapbox.com/geocoding/v5/mapbox.places/" + encodeURIComponent(`${lon},${lat}`) + ".json");
        url.searchParams.set("access_token", mapboxKey);
        url.searchParams.set("limit", "1");
        const response = await fetch(url, { signal });
        if (!response.ok) return null;
        const json = (await response.json()) as { features?: Array<{ place_name?: string; center?: [number, number] }> };
        const feature = json.features?.[0];
        if (!feature?.center) return null;
        const resultLatitude = normalizeCoordinate(feature.center[1]);
        const resultLongitude = normalizeCoordinate(feature.center[0]);
        if (resultLatitude === null || resultLongitude === null) return null;
        return { label: feature.place_name ?? "Location", latitude: resultLatitude, longitude: resultLongitude, provider: "mapbox" };
      },
    };
  }

  if (providerName === "nominatim") {
    return {
      async search(address: string, signal?: AbortSignal) {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("q", address);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("limit", "5");
        url.searchParams.set("addressdetails", "1");
        const response = await fetch(url, {
          signal,
          headers: { "Accept-Language": "en-IN" },
        });
        if (!response.ok) throw new Error(`Geocoding request failed: ${response.status}`);
        const json = (await response.json()) as Array<{ display_name?: string; lat?: string; lon?: string }>;
        return json.flatMap((feature) => {
          const lat = normalizeCoordinate(feature.lat);
          const lon = normalizeCoordinate(feature.lon);
          if (lat === null || lon === null || !validateCoordinate(lat, "latitude") || !validateCoordinate(lon, "longitude")) return [];
          return [{ label: feature.display_name ?? address, latitude: lat, longitude: lon, provider: "nominatim" }];
        });
      },
    };
  }

  return null;
}

export const imageReviewProvider: ImageReviewProvider = {
  async review() { return { state: "not_configured", risk: "review", reasons: ["Automated image verification not configured"] }; },
};
export const corroborationProvider: CorroborationProvider = {
  async review() { return { state: "not_checked", sources: [] }; },
};
export const geocodingProvider: GeocodingProvider | null = createGeocodingProvider();
