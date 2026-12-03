/**
 * Kalkulator okvirne cene (SPEC 7). Čista funkcija – bez baze i mreže.
 *
 * cena = max(minPrice, baseCity + kmVanGrada × perKm + radnici × sati × workerPerHour
 *                      + spratoviBezLifta × perFloorNoLift + (demontaža ? assemblyFee : 0))
 *        × (1 + weekendPct/100 ako je vikend ili noć)
 * raspon = [cena × 0,85 ; cena × 1,15], zaokruženo na 100 din
 */

export type PriceList = {
  baseCity: number;
  perKm: number;
  workerPerHour: number;
  minPrice: number;
  perFloorNoLift: number;
  assemblyFee: number;
  weekendPct: number;
};

/** Podrazumevani cenovnik: predlog u onboardingu i rezerva za okvirnu cenu kad u gradu nema firmi. */
export const DEFAULT_PRICE_LIST: PriceList = {
  baseCity: 3500,
  perKm: 75,
  workerPerHour: 1100,
  minPrice: 4000,
  perFloorNoLift: 300,
  assemblyFee: 2000,
  weekendPct: 20,
};

export type Handover = "CURB" | "DOOR";
export type StairsType = "STANDARD" | "NARROW" | "SPIRAL" | "OUTSIDE";

export type PriceAddress = {
  floor: number;
  hasElevator: boolean;
  handover: Handover;
  stairsType?: StairsType | null;
};

export type StairsFactors = { narrow: number; spiral: number };
export const DEFAULT_STAIRS_FACTORS: StairsFactors = { narrow: 1.25, spiral: 1.5 };

export type PriceInput = {
  totalKm: number;
  kmOutsideCity: number;
  workers: number;
  addresses: PriceAddress[];
  assembly: boolean;
  weekendOrNight: boolean;
};

/** Spratovi bez lifta, samo na adresama gde se nosi do stana; usko/spiralno stepenište vredi više. */
export function floorsWithoutLift(
  addresses: PriceAddress[],
  factors: StairsFactors = DEFAULT_STAIRS_FACTORS,
): number {
  return addresses.reduce((sum, a) => {
    if (a.hasElevator || a.handover !== "DOOR" || a.floor <= 0) return sum;
    const factor =
      a.stairsType === "NARROW" ? factors.narrow : a.stairsType === "SPIRAL" ? factors.spiral : 1;
    return sum + a.floor * factor;
  }, 0);
}

/** sati = 1 + 0,5 × (km / 10) + 0,25 × spratovi, zaokruženo na 0,5 h, najmanje 1. */
export function estimateHours(totalKm: number, floors: number): number {
  const raw = 1 + 0.5 * (Math.max(0, totalKm) / 10) + 0.25 * Math.max(0, floors);
  return Math.max(1, Math.round(raw * 2) / 2);
}

/** v1 aproksimacija: deo rute izvan kruga grada = ukupno km − 2 × radius, najmanje 0. */
export function kmOutsideCity(totalKm: number, radiusKm: number): number {
  return Math.max(0, totalKm - 2 * radiusKm);
}

export function calculatePrice(
  priceList: PriceList,
  input: PriceInput,
  factors: StairsFactors = DEFAULT_STAIRS_FACTORS,
): number {
  const floors = floorsWithoutLift(input.addresses, factors);
  const hours = estimateHours(input.totalKm, floors);
  const workers = Math.max(0, Math.floor(input.workers));

  const subtotal =
    priceList.baseCity +
    Math.max(0, input.kmOutsideCity) * priceList.perKm +
    workers * hours * priceList.workerPerHour +
    floors * priceList.perFloorNoLift +
    (input.assembly ? priceList.assemblyFee : 0);

  const base = Math.max(priceList.minPrice, subtotal);
  const surcharge = input.weekendOrNight ? 1 + priceList.weekendPct / 100 : 1;
  return Math.round(base * surcharge);
}

export function priceRange(price: number): { min: number; max: number } {
  return {
    min: Math.round((price * 0.85) / 100) * 100,
    max: Math.round((price * 1.15) / 100) * 100,
  };
}

/** Vikend (subota, nedelja) ili noć (pre 7h, posle 21h). `date` je „yyyy-mm-dd", `time` „HH:MM". */
export function isWeekendOrNight(date: string, time?: string | null): boolean {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  if (day === 0 || day === 6) return true;
  if (!time) return false;
  const [h, m] = time.split(":").map(Number);
  const minutes = h * 60 + (m || 0);
  return minutes < 7 * 60 || minutes > 21 * 60;
}

/** Primer obračuna za pregled cenovnika: selidba 8 km, 2 radnika, 3. sprat bez lifta, demontaža. */
export const SAMPLE_JOB: PriceInput = {
  totalKm: 8,
  kmOutsideCity: 0,
  workers: 2,
  addresses: [
    { floor: 3, hasElevator: false, handover: "DOOR", stairsType: "STANDARD" },
    { floor: 2, hasElevator: true, handover: "DOOR" },
  ],
  assembly: true,
  weekendOrNight: false,
};
