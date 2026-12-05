import "server-only";

import { db } from "@/lib/db";
import { searchAddresses } from "@/lib/geo-server";
import { parseFilters } from "@/lib/listing";
import type { SearchState } from "@/components/search/company-search";

import { getServiceBySlug } from "./catalog";

type Params = Record<string, string | string[] | undefined>;
const one = (p: Params, k: string) => (Array.isArray(p[k]) ? p[k]![0] : p[k]) as string | undefined;

const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "dj").trim();

/**
 * Mesto iz URL-a: `mesto` + `lat`/`lng` (izbor sa liste), ili samo `mesto` (ukucano bez izbora):
 * tada prvo grad iz šifarnika po imenu, pa adresa preko geokodera.
 */
async function resolvePlace(p: Params): Promise<SearchState["place"]> {
  return resolvePlaceText(one(p, "mesto"), one(p, "lat"), one(p, "lng"));
}

/** Mesto iz teksta (i opcionih koordinata): grad iz šifarnika po imenu, pa geokoder. */
export async function resolvePlaceText(
  raw: string | undefined,
  rawLat?: string,
  rawLng?: string,
): Promise<SearchState["place"]> {
  const label = raw?.trim().slice(0, 120);
  if (!label) return null;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (lat >= 41 && lat <= 47 && lng >= 18 && lng <= 24) return { label, lat, lng };
  const cities = await db.city.findMany({
    where: { isActive: true },
    select: { name: true, lat: true, lng: true },
  });
  const city = cities.find((c) => fold(c.name) === fold(label));
  if (city) return { label: city.name, lat: city.lat, lng: city.lng };
  const [first] = await searchAddresses(label).catch(() => []);
  return first ? { label: first.label, lat: first.lat, lng: first.lng } : null;
}

/** Odredište iz URL-a (`do` + opciono `doLat`/`doLng`); bez geokodiranja, samo se prenosi u upit. */
function parseDest(p: Params): SearchState["dest"] {
  const label = one(p, "do")?.trim().slice(0, 160);
  if (!label) return null;
  const lat = Number(one(p, "doLat"));
  const lng = Number(one(p, "doLng"));
  const ok = lat >= 41 && lat <= 47 && lng >= 18 && lng <= 24;
  return { label, lat: ok ? lat : null, lng: ok ? lng : null };
}

/** Stanje pretrage sa početne (`/?mesto=&lat=&lng=&usluga=&datum=&prikaz=` + filteri). */
export async function searchStateFrom(
  p: Params,
  fixed?: { place?: SearchState["place"]; service?: SearchState["service"] },
): Promise<SearchState> {
  const date = one(p, "datum") ?? "";
  const slug = one(p, "usluga");
  return {
    place: fixed?.place !== undefined ? fixed.place : await resolvePlace(p),
    service:
      fixed?.service !== undefined
        ? fixed.service
        : slug && /^[a-z0-9-]{1,60}$/.test(slug)
          ? await getServiceBySlug(slug)
          : null,
    dest: parseDest(p),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
    view: one(p, "prikaz") === "mapa" ? "mapa" : "lista",
    filters: parseFilters(p),
  };
}
