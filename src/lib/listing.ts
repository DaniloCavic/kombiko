/** Pretraga firmi (sprint P, „kao Booking“): filteri, udaljenost i sortiranje – čiste funkcije. */
import { CAPABILITY_KEYS, type CapabilityKey } from "./cargo";
import { haversineKm, type LatLng } from "./geo";

export type ListingVehicle = {
  body: "VAN" | "TARP" | "OPEN";
  hasLift: boolean;
  isRefrigerated: boolean;
  payloadKg: number;
  volumeM3: number | null;
  lengthCm: number | null;
};

export type ListingCard = {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  /** Slika za karticu: prva slika kombija, pa naslovna. */
  photoUrl: string | null;
  cityName: string;
  base: LatLng;
  radiusKm: number | null;
  /** Udaljenost baze od tražene tačke (null kad mesto nije zadato). */
  distanceKm: number | null;
  ratingAvg: number;
  ratingCount: number;
  jobsDone: number; // završeni poslovi preko Kombika
  issues: number; // K9: prijavljena oštećenja + „firma nije došla / otkazala“ (12 meseci)
  isVerified: boolean;
  featured: boolean;
  minPrice: number | null;
  hasWorkers: boolean;
  maxPayload: number;
  capabilities: string[];
  vehicles: ListingVehicle[];
};

export type ListingSort = "preporuceno" | "ocena" | "cena" | "udaljenost";
export type BodyKey = ListingVehicle["body"];

export type ListingFilters = {
  karoserija: BodyKey | null;
  rampa: boolean;
  hladnjaca: boolean;
  nosivost: number | null;
  zapremina: number | null;
  duzina: number | null; // m
  teret: CapabilityKey[];
  radnici: boolean;
  ocena: number | null;
  registrovana: boolean;
  udaljenost: number | null; // km od traženog mesta
  sort: ListingSort;
};

export const PAYLOAD_OPTIONS = [500, 1000, 1500, 2000, 3000] as const;
export const VOLUME_OPTIONS = [8, 10, 12, 15, 20] as const;
export const LENGTH_OPTIONS = [2, 3, 4, 5] as const;
export const RATING_OPTIONS = [3, 4, 4.5] as const;
export const DISTANCE_OPTIONS = [10, 25, 50, 100, 200] as const;
export const BODY_OPTIONS = [
  { key: "VAN", label: "Zatvoren (furgon)" },
  { key: "TARP", label: "Sa ceradom" },
  { key: "OPEN", label: "Otvoren" },
] as const;
/** Poseban teret u filteru (hladnjača ima svoj prekidač). */
export const CARGO_FILTERS = [
  { key: "heavy", label: "Teške stvari (klavir, sef)" },
  { key: "covered", label: "Zaštićeno od kiše" },
  { key: "flammable", label: "Zapaljivo / gasne boce" },
] as const;

type Params = Record<string, string | string[] | undefined>;

/** URL parametri → filteri (neispravne vrednosti se ignorišu). */
export function parseFilters(params: Params): ListingFilters {
  const one = (k: string) =>
    (Array.isArray(params[k]) ? params[k]![0] : params[k]) as string | undefined;
  const all = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(","));
  };
  const num = (k: string, allowed: readonly number[]) => {
    const n = Number(one(k));
    return allowed.includes(n) ? n : null;
  };
  const sort = one("sort");
  const body = one("karoserija");
  return {
    karoserija: BODY_OPTIONS.some((b) => b.key === body) ? (body as BodyKey) : null,
    rampa: one("rampa") === "1",
    hladnjaca: one("hladnjaca") === "1",
    nosivost: num("nosivost", PAYLOAD_OPTIONS),
    zapremina: num("zapremina", VOLUME_OPTIONS),
    duzina: num("duzina", LENGTH_OPTIONS),
    teret: [...new Set(all("teret"))].filter((t): t is CapabilityKey =>
      (CAPABILITY_KEYS as readonly string[]).includes(t),
    ),
    radnici: one("radnici") === "1",
    ocena: num("ocena", RATING_OPTIONS),
    registrovana: one("registrovana") === "1",
    udaljenost: num("udaljenost", DISTANCE_OPTIONS),
    sort: sort === "ocena" || sort === "cena" || sort === "udaljenost" ? sort : "preporuceno",
  };
}

/** Broj uključenih filtera (za dugme „Filteri (3)“). */
export function activeFilterCount(f: ListingFilters): number {
  return (
    Number(f.karoserija !== null) +
    Number(f.rampa) +
    Number(f.hladnjaca) +
    Number(f.nosivost !== null) +
    Number(f.zapremina !== null) +
    Number(f.duzina !== null) +
    f.teret.length +
    Number(f.radnici) +
    Number(f.ocena !== null) +
    Number(f.registrovana) +
    Number(f.udaljenost !== null)
  );
}

/** Udaljenost baze od tražene tačke, zaokružena na 1 km. */
export function withDistance(cards: ListingCard[], point: LatLng | null): ListingCard[] {
  return cards.map((c) => ({
    ...c,
    distanceKm: point ? Math.round(haversineKm(c.base, point)) : null,
  }));
}

/** Kombi koji ispunjava sve uslove za vozilo (tip, rampa, hladnjača, nosivost, zapremina, dužina). */
function vehicleMatches(v: ListingVehicle, f: ListingFilters): boolean {
  return (
    (f.karoserija === null || v.body === f.karoserija) &&
    (!f.rampa || v.hasLift) &&
    (!f.hladnjaca || v.isRefrigerated) &&
    (f.nosivost === null || v.payloadKg >= f.nosivost) &&
    (f.zapremina === null || (v.volumeM3 ?? 0) >= f.zapremina) &&
    (f.duzina === null || (v.lengthCm ?? 0) >= f.duzina * 100)
  );
}

export function applyFilters(cards: ListingCard[], f: ListingFilters): ListingCard[] {
  return cards.filter(
    (c) =>
      c.vehicles.some((v) => vehicleMatches(v, f)) &&
      f.teret.every((t) => c.capabilities.includes(t)) &&
      (!f.radnici || c.hasWorkers) &&
      (!f.registrovana || c.isVerified) &&
      (f.ocena === null || (c.ratingCount > 0 && c.ratingAvg >= f.ocena)) &&
      (f.udaljenost === null || c.distanceKm === null || c.distanceKm <= f.udaljenost),
  );
}

const byRating = (a: ListingCard, b: ListingCard) =>
  b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount || a.name.localeCompare(b.name, "sr");

/**
 * Preporučeno: Pro / istaknute firme prve, pa ocena. Cena: „od X din“ rastuće, bez cene na kraju.
 * Udaljenost: najbliže prvo (bez zadatog mesta isto kao preporučeno).
 */
export function sortCards(cards: ListingCard[], sort: ListingSort): ListingCard[] {
  const list = [...cards];
  if (sort === "ocena") return list.sort(byRating);
  if (sort === "cena") {
    return list.sort(
      (a, b) => (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity) || byRating(a, b),
    );
  }
  if (sort === "udaljenost" && list.some((c) => c.distanceKm !== null)) {
    return list.sort(
      (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity) || byRating(a, b),
    );
  }
  return list.sort((a, b) => Number(b.featured) - Number(a.featured) || byRating(a, b));
}

/** Parametri filtera nazad u URL (za linkove „Lista / Mapa“, sortiranje i sl.). */
export function filtersToParams(f: ListingFilters): [string, string][] {
  const out: [string, string][] = [];
  if (f.karoserija) out.push(["karoserija", f.karoserija]);
  if (f.rampa) out.push(["rampa", "1"]);
  if (f.hladnjaca) out.push(["hladnjaca", "1"]);
  if (f.nosivost !== null) out.push(["nosivost", String(f.nosivost)]);
  if (f.zapremina !== null) out.push(["zapremina", String(f.zapremina)]);
  if (f.duzina !== null) out.push(["duzina", String(f.duzina)]);
  for (const t of f.teret) out.push(["teret", t]);
  if (f.radnici) out.push(["radnici", "1"]);
  if (f.ocena !== null) out.push(["ocena", String(f.ocena)]);
  if (f.registrovana) out.push(["registrovana", "1"]);
  if (f.udaljenost !== null) out.push(["udaljenost", String(f.udaljenost)]);
  if (f.sort !== "preporuceno") out.push(["sort", f.sort]);
  return out;
}
