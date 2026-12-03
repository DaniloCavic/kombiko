/** Oblast rada firme (SPEC 12, 3.12.2026.): sedište + krug u km, ili cela Srbija. */
import { haversineKm, type LatLng } from "./geo";

export const RADIUS_OPTIONS = [
  { value: 30, label: "do 30 km" },
  { value: 50, label: "do 50 km" },
  { value: 100, label: "do 100 km" },
  { value: 200, label: "do 200 km" },
  { value: null, label: "Cela Srbija" },
] as const;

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
  return radiusKm === null ? "Cela Srbija" : `Do ${radiusKm} km od grada ${baseCity}`;
}
