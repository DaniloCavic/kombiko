import "server-only";

import { companyBase, type CoverageCompany, coversPoint } from "@/lib/coverage";
import { db } from "@/lib/db";
import { toDateInputValue } from "@/lib/format";
import { allWithinRadius, type LatLng } from "@/lib/geo";
import {
  calculatePrice,
  DEFAULT_PRICE_LIST,
  DEFAULT_STAIRS_FACTORS,
  isWeekendOrNight,
  kmOutsideCity,
  type PriceList,
  type StairsFactors,
} from "@/lib/pricing";
import { getSetting } from "@/lib/settings";

const LIVE_STATUSES = ["TRIAL", "ACTIVE", "GRACE"] as const;

/** Uslov za firme koje se vide javno i mogu da dobijaju upite (K2, SPEC 6). */
export const liveCompanyWhere = {
  status: "ACTIVE" as const,
  subscription: { status: { in: [...LIVE_STATUSES] } },
  // Bez bar jednog aktivnog kombija sa tablicama firma ne dobija upite (5B1).
  vehicles: { some: { isActive: true, plateKey: { not: null } } },
};

type PricedCompany = CoverageCompany & { priceList: PriceList };

/** Aktivne firme sa cenovnikom i oblašću rada (za okvirnu cenu, K5). */
async function pricedCompanies(): Promise<PricedCompany[]> {
  const rows = await db.company.findMany({
    where: { ...liveCompanyWhere, priceList: { isNot: null } },
    select: {
      serviceRadiusKm: true,
      baseLat: true,
      baseLng: true,
      city: { select: { lat: true, lng: true } },
      priceList: {
        select: {
          baseCity: true,
          perKm: true,
          workerPerHour: true,
          minPrice: true,
          perFloorNoLift: true,
          assemblyFee: true,
          weekendPct: true,
        },
      },
    },
  });
  return rows.map((r) => ({
    base: companyBase(r),
    radiusKm: r.serviceRadiusKm,
    priceList: r.priceList!,
  }));
}

function average(lists: PriceList[]): PriceList {
  if (lists.length === 0) return { ...DEFAULT_PRICE_LIST };
  const keys = Object.keys(DEFAULT_PRICE_LIST) as (keyof PriceList)[];
  return Object.fromEntries(
    keys.map((k) => [k, Math.round(lists.reduce((sum, l) => sum + l[k], 0) / lists.length)]),
  ) as PriceList;
}

/**
 * Prosečan cenovnik firmi čiji krug pokriva tačku (K5). Ako ih nema, podrazumevani cenovnik,
 * da klijent ipak vidi okvirnu cenu.
 */
export async function averagePriceList(point: LatLng): Promise<PriceList> {
  const companies = await pricedCompanies();
  return average(companies.filter((c) => coversPoint(c, point)).map((c) => c.priceList));
}

/** Isto, za više tačaka odjednom (jedan upit u bazu). */
export async function averagePriceListsFor(points: LatLng[]): Promise<PriceList[]> {
  const companies = await pricedCompanies();
  return points.map((p) =>
    average(companies.filter((c) => coversPoint(c, p)).map((c) => c.priceList)),
  );
}

export async function stairsFactors(): Promise<StairsFactors> {
  const [narrow, spiral] = await Promise.all([
    getSetting<number>("stairsFactorNarrow", DEFAULT_STAIRS_FACTORS.narrow),
    getSetting<number>("stairsFactorSpiral", DEFAULT_STAIRS_FACTORS.spiral),
  ]);
  return { narrow, spiral };
}

/** Procena po cenovniku jedne firme za već poslat upit (F6: predlog iznosa u formi za ponudu). */
export async function estimateForCompany(
  priceList: PriceList | null,
  request: {
    date: Date;
    timeFrom: string | null;
    flexible: boolean;
    workers: number;
    needsAssembly: boolean;
    distanceKm: number | null;
    city: { lat: number; lng: number; radiusKm: number };
    addresses: {
      lat: number | null;
      lng: number | null;
      floor: number;
      hasElevator: boolean;
      handover: "CURB" | "DOOR";
      stairsType: "STANDARD" | "NARROW" | "SPIRAL" | "OUTSIDE" | null;
    }[];
  },
): Promise<number> {
  const center = { lat: request.city.lat, lng: request.city.lng };
  const points = request.addresses.map((a) =>
    a.lat !== null && a.lng !== null ? { lat: a.lat, lng: a.lng } : center,
  );
  const km = request.distanceKm ?? 0;
  const outside = allWithinRadius(points, center, request.city.radiusKm)
    ? 0
    : kmOutsideCity(km, request.city.radiusKm);
  const list = priceList ?? (await averagePriceList(points[0] ?? center));
  return calculatePrice(
    list,
    {
      totalKm: km,
      kmOutsideCity: outside,
      workers: request.workers,
      addresses: request.addresses,
      assembly: request.needsAssembly,
      weekendOrNight: isWeekendOrNight(
        toDateInputValue(request.date),
        request.flexible ? null : request.timeFrom,
      ),
    },
    await stairsFactors(),
  );
}
