import type { MetadataRoute } from "next";

import { db } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { nearestCity } from "@/lib/coverage";
import { liveCompanyWhere } from "@/server/services/estimate";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const [cities, services, companies, trips] = await Promise.all([
    db.city.findMany({
      where: { isActive: true },
      select: { slug: true, isPilot: true, lat: true, lng: true },
    }),
    db.serviceType.findMany({ where: { isActive: true }, select: { slug: true } }),
    db.company.findMany({ where: liveCompanyWhere, select: { slug: true, updatedAt: true } }),
    db.returnTrip.findMany({
      where: { status: "OPEN", company: liveCompanyWhere },
      select: { fromLat: true, fromLng: true, toLat: true, toLng: true },
    }),
  ]);
  // K8: SEO stranice relacija sa otvorenim turama (najbliži grad polazišta i odredišta).
  const routes = new Set<string>();
  for (const t of trips) {
    const a = nearestCity({ lat: t.fromLat, lng: t.fromLng }, cities);
    const b = nearestCity({ lat: t.toLat, lng: t.toLng }, cities);
    if (a && b && a.slug !== b.slug) routes.add(`${a.slug}/${b.slug}`);
  }
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/zatrazi-ponudu`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/prazne-ture`, changeFrequency: "daily", priority: 0.8 },
    ...["kako-radi", "za-prevoznike", "cene", "kontakt", "uslovi", "privatnost"].map((p) => ({
      url: `${base}/${p}`,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...[...routes].map((r) => ({
      url: `${base}/prazne-ture/${r}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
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
