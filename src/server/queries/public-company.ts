import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";

/** Javni profil firme po slug-u (bez telefona – telefon se vidi tek na /upit/[token]). */
export const getPublicCompany = cache(async (slug: string) => {
  return db.company.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      logoUrl: true,
      coverUrl: true,
      status: true,
      isVerified: true,
      baseLat: true,
      baseLng: true,
      gallery: true,
      ratingAvg: true,
      ratingCount: true,
      cargoCapabilities: true,
      city: { select: { name: true, lat: true, lng: true } },
      services: { select: { serviceType: { select: { name: true, sortOrder: true } } } },
      serviceRadiusKm: true,
      otherServices: true,
      vehicles: {
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          payloadKg: true,
          volumeM3: true,
          lengthCm: true,
          widthCm: true,
          heightCm: true,
          hasLift: true,
          isRefrigerated: true,
          bodyType: true,
          photos: true,
        },
      },
      priceList: true,
      subscription: { select: { status: true, planCode: true } },
      reviews: {
        where: { isHidden: false },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          rating: true,
          comment: true,
          authorName: true,
          reply: true,
          damageReported: true,
          damageDescription: true,
          isReported: true,
          createdAt: true,
        },
      },
      _count: { select: { jobs: { where: { status: "DONE", requestId: { not: null } } } } },
    },
  });
});
