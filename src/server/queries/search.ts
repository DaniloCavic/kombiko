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
  const label = one(p, "mesto")?.trim().slice(0, 120);
  if (!label) return null;
  const lat = Number(one(p, "lat"));
  const lng = Number(one(p, "lng"));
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
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
    view: one(p, "prikaz") === "mapa" ? "mapa" : "lista",
    filters: parseFilters(p),
  };
}
