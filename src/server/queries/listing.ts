import "server-only";

import { companyBase, coversPoint } from "@/lib/coverage";
import { db } from "@/lib/db";
import type { LatLng } from "@/lib/geo";
import { type ListingCard, withDistance } from "@/lib/listing";
import { hasFeature } from "@/lib/plans";
import { liveCompanyWhere } from "@/server/services/estimate";
import { reliabilityFor } from "@/server/services/reputation";

/**
 * Firme koje se vide javno (i nude uslugu, ako je data). Sa zadatim mestom: samo firme čiji krug
 * rada pokriva to mesto, sa udaljenošću baze od njega.
 */
export async function listingCards(opts: {
  point?: LatLng | null;
  serviceId?: string;
  take?: number;
}): Promise<ListingCard[]> {
  const rows = await db.company.findMany({
    where: {
      ...liveCompanyWhere,
      ...(opts.serviceId ? { services: { some: { serviceTypeId: opts.serviceId } } } : {}),
    },
    take: 2000,
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      coverUrl: true,
      ratingAvg: true,
      ratingCount: true,
      isVerified: true,
      isFeatured: true,
      baseLat: true,
      baseLng: true,
      city: { select: { name: true, lat: true, lng: true } },
      serviceRadiusKm: true,
      cargoCapabilities: true,
      priceList: { select: { minPrice: true, workerPerHour: true } },
      vehicles: {
        where: { isActive: true, plateKey: { not: null } },
        orderBy: { createdAt: "asc" },
        select: {
          bodyType: true,
          hasLift: true,
          isRefrigerated: true,
          payloadKg: true,
          volumeM3: true,
          lengthCm: true,
          photos: true,
        },
      },
      subscription: { select: { status: true, planCode: true } },
      _count: { select: { jobs: { where: { status: "DONE", requestId: { not: null } } } } },
    },
  });
  const point = opts.point ?? null;
  const withBase = rows.map((r) => ({ ...r, base: companyBase(r) }));
  const covering = point
    ? withBase.filter((r) => coversPoint({ base: r.base, radiusKm: r.serviceRadiusKm }, point))
    : withBase;
  const shown = covering.slice(0, opts.take ?? 1000);
  const reliability = await reliabilityFor(shown.map((r) => r.id));
  const cards: ListingCard[] = shown.map((r) => {
    const photo = r.vehicles.find((v) => v.photos.length)?.photos[0] ?? r.coverUrl;
    const x = reliability.get(r.id);
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      logoUrl: r.logoUrl,
      photoUrl: photo ?? null,
      cityName: r.city.name,
      base: r.base,
      radiusKm: r.serviceRadiusKm,
      distanceKm: null,
      ratingAvg: r.ratingAvg,
      ratingCount: r.ratingCount,
      jobsDone: r._count.jobs,
      issues: x ? x.damage + x.companyCancels : 0,
      isVerified: r.isVerified,
      featured: r.isFeatured || hasFeature(r.subscription, "featured_badge"),
      minPrice: r.priceList?.minPrice ?? null,
      hasWorkers: (r.priceList?.workerPerHour ?? 0) > 0,
      maxPayload: Math.max(0, ...r.vehicles.map((v) => v.payloadKg)),
      capabilities: r.cargoCapabilities,
      vehicles: r.vehicles.map((v) => ({
        body: v.bodyType,
        hasLift: v.hasLift,
        isRefrigerated: v.isRefrigerated,
        payloadKg: v.payloadKg,
        volumeM3: v.volumeM3,
        lengthCm: v.lengthCm,
      })),
    };
  });
  return withDistance(cards, point);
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
