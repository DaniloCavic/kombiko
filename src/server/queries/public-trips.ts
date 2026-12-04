import "server-only";

import { db } from "@/lib/db";
import { fromDateInputValue, toDateInputValue, todayInBelgrade } from "@/lib/format";
import { haversineKm, type LatLng } from "@/lib/geo";
import { hasFeature } from "@/lib/plans";
import { dateFits } from "@/lib/return-trips";
import { liveCompanyWhere } from "@/server/services/estimate";

/** Pretraga: polazište/odredište su „blizu“ ako su u odstupanju ture, a najmanje 25 km. */
const SEARCH_MIN_KM = 25;

export type PublicTrip = {
  id: string;
  fromName: string;
  toName: string;
  from: LatLng;
  to: LatLng;
  departFrom: string;
  departTo: string;
  timeFrom: string | null;
  freeSpace: "FULL" | "PARTIAL";
  freeVolumeM3: number | null;
  maxDetourKm: number;
  priceType: "FIXED" | "DISCOUNT";
  fixedPrice: number | null;
  discountPct: number | null;
  note: string | null;
  vehicle: { name: string; payloadKg: number; hasLift: boolean; bodyType: string } | null;
  company: {
    slug: string;
    name: string;
    logoUrl: string | null;
    ratingAvg: number;
    ratingCount: number;
    isVerified: boolean;
  };
  pro: boolean;
};

/** Otvorene ture firmi koje se vide javno; filter po polazištu, odredištu i datumu (K8). */
export async function openTrips(opts: {
  from?: LatLng | null;
  to?: LatLng | null;
  date?: string;
  companyId?: string;
  take?: number;
}): Promise<PublicTrip[]> {
  const today = todayInBelgrade();
  const rows = await db.returnTrip.findMany({
    where: {
      status: "OPEN",
      departTo: { gte: fromDateInputValue(today) },
      company: liveCompanyWhere,
      ...(opts.companyId ? { companyId: opts.companyId } : {}),
    },
    orderBy: [{ departFrom: "asc" }, { createdAt: "asc" }],
    take: 500,
    include: {
      vehicle: { select: { name: true, payloadKg: true, hasLift: true, bodyType: true } },
      company: {
        select: {
          slug: true,
          name: true,
          logoUrl: true,
          ratingAvg: true,
          ratingCount: true,
          isVerified: true,
          isFeatured: true,
          subscription: { select: { status: true, planCode: true } },
        },
      },
    },
  });
  const near = (a: LatLng, b: LatLng, detour: number) =>
    haversineKm(a, b) <= Math.max(detour, SEARCH_MIN_KM);
  const list = rows
    .filter((t) => !opts.from || near({ lat: t.fromLat, lng: t.fromLng }, opts.from, t.maxDetourKm))
    .filter((t) => !opts.to || near({ lat: t.toLat, lng: t.toLng }, opts.to, t.maxDetourKm))
    .filter(
      (t) =>
        !opts.date ||
        dateFits(
          { departFrom: toDateInputValue(t.departFrom), departTo: toDateInputValue(t.departTo) },
          opts.date,
          true,
        ),
    )
    .map((t): PublicTrip => ({
      id: t.id,
      fromName: t.fromName,
      toName: t.toName,
      from: { lat: t.fromLat, lng: t.fromLng },
      to: { lat: t.toLat, lng: t.toLng },
      departFrom: toDateInputValue(t.departFrom),
      departTo: toDateInputValue(t.departTo),
      timeFrom: t.timeFrom,
      freeSpace: t.freeSpace,
      freeVolumeM3: t.freeVolumeM3,
      maxDetourKm: t.maxDetourKm,
      priceType: t.priceType,
      fixedPrice: t.fixedPrice,
      discountPct: t.discountPct,
      note: t.note,
      vehicle: t.vehicle,
      company: {
        slug: t.company.slug,
        name: t.company.name,
        logoUrl: t.company.logoUrl,
        ratingAvg: t.company.ratingAvg,
        ratingCount: t.company.ratingCount,
        isVerified: t.company.isVerified,
      },
      pro: t.company.isFeatured || hasFeature(t.company.subscription, "featured_badge"),
    }));
  // F14: ture Pro firmi su prve u listi (u okviru istog datuma polaska ostaje redosled po datumu).
  list.sort((a, b) => Number(b.pro) - Number(a.pro) || a.departFrom.localeCompare(b.departFrom));
  return list.slice(0, opts.take ?? 200);
}
