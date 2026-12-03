import type { MetadataRoute } from "next";

import { db } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { liveCompanyWhere } from "@/server/services/estimate";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const [cities, services, companies] = await Promise.all([
    db.city.findMany({ where: { isActive: true }, select: { slug: true, isPilot: true } }),
    db.serviceType.findMany({ where: { isActive: true }, select: { slug: true } }),
    db.company.findMany({ where: liveCompanyWhere, select: { slug: true, updatedAt: true } }),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/zatrazi-ponudu`, changeFrequency: "monthly", priority: 0.9 },
    ...cities.map((c) => ({
      url: `${base}/prevoz/${c.slug}`,
      changeFrequency: "daily" as const,
      priority: c.isPilot ? 0.8 : 0.5,
    })),
    ...cities
      .filter((c) => c.isPilot)
      .flatMap((c) =>
        services.map((s) => ({
          url: `${base}/prevoz/${c.slug}/${s.slug}`,
          changeFrequency: "daily" as const,
          priority: 0.7,
        })),
      ),
    ...companies.map((c) => ({
      url: `${base}/f/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
