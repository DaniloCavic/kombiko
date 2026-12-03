import "server-only";

import { coversPoint } from "@/lib/coverage";
import { db } from "@/lib/db";
import type { LatLng } from "@/lib/geo";
import type { ListingCard } from "@/lib/listing";
import { hasFeature } from "@/lib/plans";
import { liveCompanyWhere } from "@/server/services/estimate";

/** Firme koje se vide javno (i nude uslugu, ako je data). */
export async function listingCards(opts: {
  point?: LatLng; // centar grada: firme čiji krug rada ga pokriva
  serviceId?: string;
  take?: number;
}): Promise<ListingCard[]> {
  const rows = await db.company.findMany({
    where: {
      ...liveCompanyWhere,
      ...(opts.serviceId ? { services: { some: { serviceTypeId: opts.serviceId } } } : {}),
    },
    take: opts.point ? 1000 : (opts.take ?? 200),
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      ratingAvg: true,
      ratingCount: true,
      isVerified: true,
      isFeatured: true,
      worksWeekends: true,
      city: { select: { name: true, lat: true, lng: true } },
      serviceRadiusKm: true,
      priceList: { select: { minPrice: true, workerPerHour: true } },
      vehicles: { where: { isActive: true }, select: { payloadKg: true } },
      subscription: { select: { status: true, planCode: true } },
      _count: { select: { jobs: { where: { status: "DONE" } } } },
    },
  });
  const point = opts.point;
  const covering = point
    ? rows.filter((r) => coversPoint({ base: r.city, radiusKm: r.serviceRadiusKm }, point))
    : rows;
  return covering.slice(0, opts.take ?? 200).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    logoUrl: r.logoUrl,
    cityName: r.city.name,
    ratingAvg: r.ratingAvg,
    ratingCount: r.ratingCount,
    jobsDone: r._count.jobs,
    isVerified: r.isVerified,
    featured: r.isFeatured || hasFeature(r.subscription, "featured_badge"),
    worksWeekends: r.worksWeekends,
    minPrice: r.priceList?.minPrice ?? null,
    hasWorkers: (r.priceList?.workerPerHour ?? 0) > 0,
    maxPayload: Math.max(0, ...r.vehicles.map((v) => v.payloadKg)),
  }));
}

export async function latestReviews(take = 4) {
  return db.review.findMany({
    where: { isHidden: false, company: liveCompanyWhere },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      rating: true,
      comment: true,
      authorName: true,
      company: { select: { name: true, slug: true } },
    },
  });
}
