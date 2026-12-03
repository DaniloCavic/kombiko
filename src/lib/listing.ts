/** Lista firmi (K2): filteri i sortiranje kao čiste funkcije. */

export type ListingCard = {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  cityName: string;
  ratingAvg: number;
  ratingCount: number;
  jobsDone: number; // završeni poslovi preko Kombika
  issues: number; // K9: prijavljena oštećenja + „firma nije došla / otkazala“ (12 meseci)
  isVerified: boolean;
  featured: boolean;
  worksWeekends: boolean;
  minPrice: number | null;
  hasWorkers: boolean;
  maxPayload: number;
};

export type ListingSort = "preporuceno" | "ocena" | "cena";
export type ListingFilters = {
  radnici: boolean;
  vikend: boolean;
  nosivost: number | null;
  ocena: number | null;
  sort: ListingSort;
};

export const PAYLOAD_OPTIONS = [500, 1000, 1500, 2000] as const;
export const RATING_OPTIONS = [3, 4, 4.5] as const;

/** URL parametri → filteri (neispravne vrednosti se ignorišu). */
export function parseFilters(
  params: Record<string, string | string[] | undefined>,
): ListingFilters {
  const one = (k: string) =>
    (Array.isArray(params[k]) ? params[k]![0] : params[k]) as string | undefined;
  const num = (k: string, allowed: readonly number[]) => {
    const n = Number(one(k));
    return allowed.includes(n) ? n : null;
  };
  const sort = one("sort");
  return {
    radnici: one("radnici") === "1",
    vikend: one("vikend") === "1",
    nosivost: num("nosivost", PAYLOAD_OPTIONS),
    ocena: num("ocena", RATING_OPTIONS),
    sort: sort === "ocena" || sort === "cena" ? sort : "preporuceno",
  };
}

export function applyFilters(cards: ListingCard[], f: ListingFilters): ListingCard[] {
  return cards.filter(
    (c) =>
      (!f.radnici || c.hasWorkers) &&
      (!f.vikend || c.worksWeekends) &&
      (f.nosivost === null || c.maxPayload >= f.nosivost) &&
      (f.ocena === null || (c.ratingCount > 0 && c.ratingAvg >= f.ocena)),
  );
}

const byRating = (a: ListingCard, b: ListingCard) =>
  b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount || a.name.localeCompare(b.name, "sr");

/** Preporučeno: Pro / istaknute firme prve, pa ocena. Cena: „od X din“ rastuće, bez cene na kraju. */
export function sortCards(cards: ListingCard[], sort: ListingSort): ListingCard[] {
  const list = [...cards];
  if (sort === "ocena") return list.sort(byRating);
  if (sort === "cena") {
    return list.sort(
      (a, b) => (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity) || byRating(a, b),
    );
  }
  return list.sort((a, b) => Number(b.featured) - Number(a.featured) || byRating(a, b));
}
