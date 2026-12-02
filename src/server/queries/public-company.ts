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
      worksWeekends: true,
      workingHours: true,
      gallery: true,
      ratingAvg: true,
      ratingCount: true,
      cargoCapabilities: true,
      city: { select: { name: true } },
      services: { select: { serviceType: { select: { name: true, sortOrder: true } } } },
      areas: { select: { city: { select: { name: true, isPilot: true } } } },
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
          hasTarp: true,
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
          createdAt: true,
        },
      },
      _count: { select: { jobs: { where: { status: "DONE" } } } },
    },
  });
});
