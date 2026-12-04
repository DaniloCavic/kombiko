/** Oblast rada firme (SPEC 12, 4.12.2026.): adresa baze + krug u km, ili cela Srbija. */
import { haversineKm, type LatLng } from "./geo";

export const RADIUS_VALUES = [50, 100, 150, 200, 300] as const;
export type RadiusKm = (typeof RADIUS_VALUES)[number] | null;
export const DEFAULT_RADIUS_KM = 150;

export const RADIUS_OPTIONS: { value: RadiusKm; label: string }[] = [
  ...RADIUS_VALUES.map((v) => ({ value: v, label: `do ${v} km` })),
  { value: null, label: "Cela Srbija" },
];

/** Tačka od koje se računa krug: adresa baze, a dok je firma ne upiše – centar njenog grada. */
export function companyBase(c: {
  baseLat: number | null;
  baseLng: number | null;
  city: LatLng;
}): LatLng {
  return c.baseLat !== null && c.baseLng !== null
    ? { lat: c.baseLat, lng: c.baseLng }
    : { lat: c.city.lat, lng: c.city.lng };
}

export type CoverageCompany = { base: LatLng; radiusKm: number | null };

/** Firma pokriva tačku ako je u krugu od sedišta (null = cela Srbija). */
export function coversPoint(company: CoverageCompany, point: LatLng): boolean {
  return company.radiusKm === null || haversineKm(company.base, point) <= company.radiusKm;
}

/** Upit je za firmu ako je preuzimanje ili dostava (bilo koja adresa) u njenom krugu. */
export function coversAny(company: CoverageCompany, points: LatLng[]): boolean {
  return points.some((p) => coversPoint(company, p));
}

export function radiusLabel(radiusKm: number | null, baseCity: string): string {
  return radiusKm === null ? "Cela Srbija" : `Do ${radiusKm} km od baze (${baseCity})`;
}

/** Najbliži grad iz šifarnika (grad firme se određuje iz adrese baze). */
export function nearestCity<T extends LatLng>(point: LatLng, cities: T[]): T | null {
  let best: T | null = null;
  let bestKm = Infinity;
  for (const c of cities) {
    const km = haversineKm(point, c);
    if (km < bestKm) {
      best = c;
      bestKm = km;
    }
  }
  return best;
}
