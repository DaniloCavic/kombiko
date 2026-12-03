import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";

export const getCityBySlug = cache((slug: string) =>
  db.city.findFirst({
    where: { slug, isActive: true },
    select: { id: true, name: true, slug: true, isPilot: true, lat: true, lng: true },
  }),
);

export const getServiceBySlug = cache((slug: string) =>
  db.serviceType.findFirst({
    where: { slug, isActive: true },
    select: { id: true, name: true, slug: true },
  }),
);

export const getServices = cache(() =>
  db.serviceType.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true },
  }),
);

export const getActiveCities = cache(() =>
  db.city.findMany({
    where: { isActive: true },
    orderBy: [{ isPilot: "desc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, isPilot: true },
  }),
);
