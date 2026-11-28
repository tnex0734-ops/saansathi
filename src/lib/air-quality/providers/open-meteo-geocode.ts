import { z } from "zod";
import type { GeocodedLocation } from "@/types/air-quality";
import { getFreshCache, setCache } from "../cache";
import { fetchJsonWithTimeout } from "../fetch-json";

const OpenMeteoGeocodeResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  country_code: z.string().optional(),
  country: z.string().optional(),
  admin1: z.string().optional(),
  timezone: z.string().optional(),
  postcodes: z.array(z.string()).optional(),
});

const OpenMeteoGeocodeResponseSchema = z.object({
  results: z.array(OpenMeteoGeocodeResultSchema).optional(),
});

export const QUICK_INDIAN_CITIES: GeocodedLocation[] = [
  {
    id: "preset-delhi",
    name: "Delhi",
    label: "Delhi, NCT of Delhi, India",
    admin1: "National Capital Territory of Delhi",
    country: "India",
    countryCode: "IN",
    latitude: 28.65195,
    longitude: 77.23149,
    timezone: "Asia/Kolkata",
    postcodes: ["110001"],
    source: "preset",
  },
  {
    id: "preset-gurugram",
    name: "Gurugram",
    label: "Gurugram, Haryana, India",
    admin1: "Haryana",
    country: "India",
    countryCode: "IN",
    latitude: 28.4595,
    longitude: 77.0266,
    timezone: "Asia/Kolkata",
    postcodes: ["122001"],
    source: "preset",
  },
  {
    id: "preset-noida",
    name: "Noida",
    label: "Noida, Uttar Pradesh, India",
    admin1: "Uttar Pradesh",
    country: "India",
    countryCode: "IN",
    latitude: 28.5355,
    longitude: 77.391,
    timezone: "Asia/Kolkata",
    postcodes: ["201301"],
    source: "preset",
  },
  {
    id: "preset-lucknow",
    name: "Lucknow",
    label: "Lucknow, Uttar Pradesh, India",
    admin1: "Uttar Pradesh",
    country: "India",
    countryCode: "IN",
    latitude: 26.8467,
    longitude: 80.9462,
    timezone: "Asia/Kolkata",
    postcodes: ["226001"],
    source: "preset",
  },
  {
    id: "preset-patna",
    name: "Patna",
    label: "Patna, Bihar, India",
    admin1: "Bihar",
    country: "India",
    countryCode: "IN",
    latitude: 25.5941,
    longitude: 85.1376,
    timezone: "Asia/Kolkata",
    postcodes: ["800001"],
    source: "preset",
  },
  {
    id: "preset-mumbai",
    name: "Mumbai",
    label: "Mumbai, Maharashtra, India",
    admin1: "Maharashtra",
    country: "India",
    countryCode: "IN",
    latitude: 19.076,
    longitude: 72.8777,
    timezone: "Asia/Kolkata",
    postcodes: ["400001"],
    source: "preset",
  },
  {
    id: "preset-bengaluru",
    name: "Bengaluru",
    label: "Bengaluru, Karnataka, India",
    admin1: "Karnataka",
    country: "India",
    countryCode: "IN",
    latitude: 12.9716,
    longitude: 77.5946,
    timezone: "Asia/Kolkata",
    postcodes: ["560001"],
    source: "preset",
  },
  {
    id: "preset-kolkata",
    name: "Kolkata",
    label: "Kolkata, West Bengal, India",
    admin1: "West Bengal",
    country: "India",
    countryCode: "IN",
    latitude: 22.5726,
    longitude: 88.3639,
    timezone: "Asia/Kolkata",
    postcodes: ["700001"],
    source: "preset",
  },
];

const PIN_PREFIX_TO_CITY_ID: Array<{ prefix: string; cityId: string }> = [
  { prefix: "110", cityId: "preset-delhi" },
  { prefix: "122", cityId: "preset-gurugram" },
  { prefix: "201", cityId: "preset-noida" },
  { prefix: "226", cityId: "preset-lucknow" },
  { prefix: "800", cityId: "preset-patna" },
  { prefix: "400", cityId: "preset-mumbai" },
  { prefix: "560", cityId: "preset-bengaluru" },
  { prefix: "700", cityId: "preset-kolkata" },
];

const QUICK_CITY_BY_ID = new Map(QUICK_INDIAN_CITIES.map((city) => [city.id, city]));

const PIN_PREFIX_HINTS: Array<{ prefix: string; city: GeocodedLocation }> =
  PIN_PREFIX_TO_CITY_ID.flatMap(({ prefix, cityId }) => {
    const city = QUICK_CITY_BY_ID.get(cityId);
    return city ? [{ prefix, city }] : [];
  });

export function formatGeocodeLabel(item: {
  name: string;
  admin1?: string;
  country?: string;
}): string {
  return [item.name, item.admin1, item.country].filter(Boolean).join(", ");
}

export async function searchLocations(query: string): Promise<{
  results: GeocodedLocation[];
  source: "open_meteo_geocoding" | "preset_fallback";
  warning?: string;
}> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { results: [], source: "open_meteo_geocoding" };
  }

  const cacheKey = `geocode:${trimmed.toLowerCase()}`;
  const cached = getFreshCache<GeocodedLocation[]>(cacheKey);
  if (cached) {
    return { results: cached, source: "open_meteo_geocoding" };
  }

  const endpoint = new URL("https://geocoding-api.open-meteo.com/v1/search");
  endpoint.searchParams.set("name", trimmed);
  endpoint.searchParams.set("count", "8");
  endpoint.searchParams.set("language", "en");
  endpoint.searchParams.set("format", "json");

  try {
    const outcome = await fetchJsonWithTimeout(endpoint.toString(), 8000);
    if (!outcome.ok) {
      throw new Error(`Open-Meteo geocoding returned HTTP ${outcome.status}`);
    }

    const parsed = OpenMeteoGeocodeResponseSchema.safeParse(outcome.data);
    if (!parsed.success) {
      throw new Error("Malformed Open-Meteo geocoding payload");
    }

    const mapped: GeocodedLocation[] = (parsed.data.results ?? []).map((item) => ({
      id: `om-${item.id}`,
      name: item.name,
      label: formatGeocodeLabel(item),
      admin1: item.admin1,
      country: item.country,
      countryCode: item.country_code,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone ?? "Asia/Kolkata",
      postcodes: item.postcodes,
      source: "open_meteo_geocoding",
    }));

    // Prioritize India results gently first while keeping global matches visible
    mapped.sort((a, b) => {
      if (a.countryCode === "IN" && b.countryCode !== "IN") return -1;
      if (a.countryCode !== "IN" && b.countryCode === "IN") return 1;
      return 0;
    });

    if (mapped.length > 0) {
      setCache(cacheKey, mapped, 15 * 60 * 1000);
      return { results: mapped, source: "open_meteo_geocoding" };
    }

    // Check Indian 6-digit PIN prefix match if Open-Meteo geocoder has no direct PIN record
    if (/^\d{6}$/.test(trimmed)) {
      const prefix = trimmed.slice(0, 3);
      const pinMatch = PIN_PREFIX_HINTS.find((entry) => entry.prefix === prefix);
      if (pinMatch) {
        const result: GeocodedLocation = {
          ...pinMatch.city,
          id: `pin-${trimmed}`,
          label: `${pinMatch.city.name} (PIN ${trimmed} city region), India`,
          source: "preset",
        };
        return {
          results: [result],
          source: "preset_fallback",
          warning: `Exact PIN ${trimmed} centroid matched to ${pinMatch.city.name} city coordinates. Confirm before saving.`,
        };
      }
    }

    return { results: [], source: "open_meteo_geocoding" };
  } catch {
    const lower = trimmed.toLowerCase();
    const localMatches = QUICK_INDIAN_CITIES.filter(
      (city) =>
        city.name.toLowerCase().includes(lower) ||
        city.label.toLowerCase().includes(lower) ||
        city.postcodes?.some((p) => p.startsWith(trimmed))
    );
    return {
      results: localMatches,
      source: "preset_fallback",
      warning:
        localMatches.length > 0
          ? "Live geocoder was unreachable; showing built-in regional city coordinates."
          : "Live geocoder is unreachable right now. Try selecting a quick city or retry in a moment.",
    };
  }
}
