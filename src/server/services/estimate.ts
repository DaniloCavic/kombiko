import "server-only";

import { db } from "@/lib/db";
import {
  DEFAULT_PRICE_LIST,
  DEFAULT_STAIRS_FACTORS,
  type PriceList,
  type StairsFactors,
} from "@/lib/pricing";
import { getSetting } from "@/lib/settings";

const LIVE_STATUSES = ["TRIAL", "ACTIVE", "GRACE"] as const;

/** Uslov za firme koje se vide javno i mogu da dobijaju upite (K2, SPEC 6). */
export const liveCompanyWhere = {
  status: "ACTIVE" as const,
  subscription: { status: { in: [...LIVE_STATUSES] } },
};

/**
 * Prosečan cenovnik aktivnih firmi koje rade u gradu (K5). Ako firmi još nema,
 * podrazumevani cenovnik, da klijent ipak vidi okvirnu cenu.
 */
export async function averagePriceList(cityId: string): Promise<PriceList> {
  const lists = await db.priceList.findMany({
    where: { company: { ...liveCompanyWhere, areas: { some: { cityId } } } },
    select: {
      baseCity: true,
      perKm: true,
      workerPerHour: true,
      minPrice: true,
      perFloorNoLift: true,
      assemblyFee: true,
      weekendPct: true,
    },
  });
  if (lists.length === 0) return { ...DEFAULT_PRICE_LIST };
  const keys = Object.keys(lists[0]) as (keyof PriceList)[];
  return Object.fromEntries(
    keys.map((k) => [k, Math.round(lists.reduce((sum, l) => sum + l[k], 0) / lists.length)]),
  ) as PriceList;
}

export async function stairsFactors(): Promise<StairsFactors> {
  const [narrow, spiral] = await Promise.all([
    getSetting<number>("stairsFactorNarrow", DEFAULT_STAIRS_FACTORS.narrow),
    getSetting<number>("stairsFactorSpiral", DEFAULT_STAIRS_FACTORS.spiral),
  ]);
  return { narrow, spiral };
}
