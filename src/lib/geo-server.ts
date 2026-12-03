import "server-only";

import {
  type AddressSuggestion,
  estimateRouteKm,
  formatPhotonFeatures,
  type LatLng,
  SERBIA_BBOX,
} from "./geo";

const USER_AGENT = "Kombiko/1.0 (kombi prevoz; https://kombiko.rs)";
const TIMEOUT_MS = 5000;

/** Mali keš u memoriji (SPEC 7: „keširaj"), da isti upit ne ide dvaput na spoljni servis. */
function createCache<T>(max: number, ttlMs: number) {
  const map = new Map<string, { value: T; expires: number }>();
  return {
    get(key: string): T | undefined {
      const hit = map.get(key);
      if (!hit) return undefined;
      if (hit.expires < Date.now()) {
        map.delete(key);
        return undefined;
      }
      return hit.value;
    },
    set(key: string, value: T) {
      if (map.size >= max) map.delete(map.keys().next().value!);
      map.set(key, { value, expires: Date.now() + ttlMs });
    },
  };
}

const searchCache = createCache<AddressSuggestion[]>(2000, 24 * 60 * 60 * 1000);
const routeCache = createCache<number>(2000, 7 * 24 * 60 * 60 * 1000);

/** Predlog adresa preko Photon-a (OpenStreetMap), sa prednošću za tačke blizu grada. */
export async function searchAddresses(query: string, near?: LatLng): Promise<AddressSuggestion[]> {
  const q = query.trim().slice(0, 120);
  if (q.length < 3) return [];
  const cacheKey = `${q.toLowerCase()}|${near ? `${near.lat.toFixed(2)},${near.lng.toFixed(2)}` : ""}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const base = (process.env.GEOCODER_URL || "https://photon.komoot.io").replace(/\/$/, "");
  const url = new URL(`${base}/api/`);
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "6");
  url.searchParams.set("bbox", SERBIA_BBOX);
  if (near) {
    url.searchParams.set("lat", String(near.lat));
    url.searchParams.set("lon", String(near.lng));
  }

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Photon ${res.status}`);
    const json = (await res.json()) as { features?: Parameters<typeof formatPhotonFeatures>[0] };
    const result = formatPhotonFeatures(json.features ?? []);
    searchCache.set(cacheKey, result);
    return result;
  } catch (e) {
    console.warn("[geo] Predlog adresa nije dostupan:", e instanceof Error ? e.message : e);
    return [];
  }
}

/**
 * Dužina rute u km preko OpenRouteService (driving-car). Ako ključ nije postavljen ili servis
 * ne odgovori: vazdušna linija × 1,3 i `isEstimate = true`.
 */
export async function routeDistanceKm(
  points: LatLng[],
): Promise<{ km: number; isEstimate: boolean }> {
  if (points.length < 2) return { km: 0, isEstimate: true };
  const key = process.env.ORS_API_KEY;
  const cacheKey = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(";");
  const cached = routeCache.get(cacheKey);
  if (cached !== undefined) return { km: cached, isEstimate: false };

  if (key) {
    try {
      const res = await fetch("https://api.openrouteservice.org/v2/directions/driving-car", {
        method: "POST",
        headers: {
          Authorization: key,
          "Content-Type": "application/json",
          "User-Agent": USER_AGENT,
        },
        body: JSON.stringify({ coordinates: points.map((p) => [p.lng, p.lat]) }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`ORS ${res.status}`);
      const json = (await res.json()) as { routes?: { summary?: { distance?: number } }[] };
      const meters = json.routes?.[0]?.summary?.distance;
      if (typeof meters === "number") {
        const km = Math.round(meters / 100) / 10;
        routeCache.set(cacheKey, km);
        return { km, isEstimate: false };
      }
    } catch (e) {
      console.warn(
        "[geo] Ruta nije dostupna, koristi se procena:",
        e instanceof Error ? e.message : e,
      );
    }
  }
  return { km: estimateRouteKm(points), isEstimate: true };
}
