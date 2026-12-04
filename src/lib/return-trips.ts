/**
 * Prazne povratne ture (F14, SPEC 7): poklapanje upita i ture, cena ture i istek. Čiste funkcije.
 */
import { addDays } from "./format";
import { haversineKm, type LatLng } from "./geo";

/** Fleksibilan upit odgovara turi i ±2 dana oko prozora polaska. */
export const FLEXIBLE_DAYS = 2;
export const DETOUR_OPTIONS = [10, 20, 30, 50] as const;
export const MAX_WINDOW_DAYS = 7;

export type TripForMatch = {
  from: LatLng;
  to: LatLng;
  /** „yyyy-mm-dd“ */
  departFrom: string;
  departTo: string;
  maxDetourKm: number;
};

export type RequestForMatch = {
  pickup: LatLng;
  dropoff: LatLng;
  date: string;
  flexible: boolean;
};

/** Datum upita je u prozoru polaska ture (fleksibilan upit: ±2 dana). */
export function dateFits(
  trip: Pick<TripForMatch, "departFrom" | "departTo">,
  date: string,
  flexible: boolean,
) {
  const slack = flexible ? FLEXIBLE_DAYS : 0;
  return date >= addDays(trip.departFrom, -slack) && date <= addDays(trip.departTo, slack);
}

/**
 * Tura odgovara upitu ako je preuzimanje do `maxDetourKm` od polazišta ture, dostava do
 * `maxDetourKm` od odredišta, a datum u prozoru polaska.
 */
export function matchesTrip(trip: TripForMatch, req: RequestForMatch): boolean {
  return (
    haversineKm(trip.from, req.pickup) <= trip.maxDetourKm &&
    haversineKm(trip.to, req.dropoff) <= trip.maxDetourKm &&
    dateFits(trip, req.date, req.flexible)
  );
}

export type TripPrice = {
  priceType: "FIXED" | "DISCOUNT";
  fixedPrice: number | null;
  discountPct: number | null;
};

/** Cena za upit sa ture: fiksna cena ture, ili izračunata cena umanjena za popust (na 100 din). */
export function tripPrice(trip: TripPrice, calculated: number): number {
  if (trip.priceType === "FIXED" && trip.fixedPrice !== null) return trip.fixedPrice;
  const pct = Math.min(90, Math.max(0, trip.discountPct ?? 0));
  return Math.round((calculated * (1 - pct / 100)) / 100) * 100;
}

/** Tekst cene za prikaz: „8.000 din“ ili „30% jeftinije od cenovnika“. */
export function tripPriceLabel(trip: TripPrice, formatRsd: (n: number) => string): string {
  return trip.priceType === "FIXED" && trip.fixedPrice !== null
    ? formatRsd(trip.fixedPrice)
    : `${trip.discountPct ?? 0}% jeftinije od cenovnika`;
}

/** Otvorena tura kojoj je prošao poslednji dan polaska → EXPIRED (cron). */
export function isTripExpired(trip: { status: string; departTo: string }, today: string): boolean {
  return trip.status === "OPEN" && trip.departTo < today;
}

/** Firma može ponovo da otvori turu (ima još mesta ili je otkazala) dok polazak nije prošao. */
export function canReopen(trip: { status: string; departTo: string }, today: string): boolean {
  return (trip.status === "BOOKED" || trip.status === "CANCELLED") && trip.departTo >= today;
}

/** „12.12.“ ili „12.12. – 14.12.“ */
export function tripWindowLabel(departFrom: string, departTo: string): string {
  const f = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;
  return departFrom === departTo
    ? `${f(departFrom)}${departFrom.slice(0, 4)}.`
    : `${f(departFrom)} – ${f(departTo)}${departTo.slice(0, 4)}.`;
}
