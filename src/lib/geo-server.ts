import "server-only";

import {
  type AddressSuggestion,
  estimateRouteKm,
  formatPhotonFeatures,
  type LatLng,
  type PhotonFeature,
  SERBIA_BBOX,
  typedHouseNumber,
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

// Bez stajališta, lokala i turističkih objekata – samo ulice, kuće i mesta.
const EXCLUDED_TAGS = [
  "!highway:bus_stop",
  "!highway:platform",
  "!public_transport",
  "!tourism",
  "!amenity",
  "!shop",
  "!office",
  "!leisure",
];

async function photon(q: string, near?: LatLng): Promise<PhotonFeature[]> {
  const base = (process.env.GEOCODER_URL || "https://photon.komoot.io").replace(/\/$/, "");
  const url = new URL(`${base}/api/`);
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "10");
  url.searchParams.set("bbox", SERBIA_BBOX);
  for (const tag of EXCLUDED_TAGS) url.searchParams.append("osm_tag", tag);
  if (near) {
    url.searchParams.set("lat", String(near.lat));
    url.searchParams.set("lon", String(near.lng));
  }
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Photon ${res.status}`);
  const json = (await res.json()) as { features?: PhotonFeature[] };
  return json.features ?? [];
}

/**
 * Predlog adresa preko Photon-a (OpenStreetMap). Ako klijent nije upisao grad, dodaje se izabrani
 * grad; rezultati su latinicom, samo iz Srbije, najbliži gradu prvi.
 */
export async function searchAddresses(
  query: string,
  near?: LatLng,
  cityName?: string,
): Promise<AddressSuggestion[]> {
  const q = query.trim().slice(0, 120);
  if (q.length < 3) return [];
  const withCity = cityName && !q.includes(",") ? `${q}, ${cityName}` : q;
  const cacheKey = `${withCity.toLowerCase()}|${near ? `${near.lat.toFixed(2)},${near.lng.toFixed(2)}` : ""}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  try {
    const typedNumber = typedHouseNumber(q);
    // Kad je klijent sam upisao grad (posle zareza), redosled je po poklapanju, ne po blizini.
    const sortNear = withCity !== q ? near : undefined;
    let result = formatPhotonFeatures(await photon(withCity, near), {
      typedNumber,
      near: sortNear,
    });
    // Adresa u drugom gradu (npr. dostava Novi Sad → Vranje): ponovo bez dodatog grada.
    if (result.length < 2 && withCity !== q) {
      const extra = formatPhotonFeatures(await photon(q, near), { typedNumber, near: sortNear });
      result = [...result, ...extra.filter((e) => !result.some((r) => r.label === e.label))];
    }
    // Ukucan grad posle zareza („…, Vranje“): predlozi iz tog grada prvi.
    if (withCity === q && q.includes(",")) {
      const wanted = q.split(",").pop()!.trim().toLowerCase();
      if (wanted.length >= 3) {
        const inPlace = (label: string) =>
          label.toLowerCase().split(",").pop()!.trim().startsWith(wanted) ? 0 : 1;
        result = [...result].sort((a, b) => inPlace(a.label) - inPlace(b.label));
      }
    }
    result = result.slice(0, 6);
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
