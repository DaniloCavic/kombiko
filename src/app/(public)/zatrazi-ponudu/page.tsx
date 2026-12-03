import type { Metadata } from "next";

import { RequestForm } from "@/components/request/request-form";
import { db } from "@/lib/db";
import { addDays, todayInBelgrade } from "@/lib/format";
import { averagePriceList, liveCompanyWhere, stairsFactors } from "@/server/services/estimate";

export const metadata: Metadata = {
  title: "Zatraži ponudu za kombi prevoz",
  description:
    "Opišite selidbu ili prevoz za 3 minuta, bez registracije. Odmah vidite okvirnu cenu, a ponude firmi stižu emailom.",
};

export default async function RequestPage({ searchParams }: PageProps<"/zatrazi-ponudu">) {
  const { firma, grad, usluga } = await searchParams;

  const [pilotCities, services, stairs] = await Promise.all([
    db.city.findMany({
      where: { isActive: true, isPilot: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, lat: true, lng: true, radiusKm: true },
    }),
    db.serviceType.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    stairsFactors(),
  ]);
  const cities = await Promise.all(
    pilotCities.map(async (c) => ({ ...c, priceList: await averagePriceList(c.id) })),
  );

  const company =
    typeof firma === "string"
      ? await db.company.findFirst({
          where: { slug: firma, ...liveCompanyWhere },
          select: { slug: true, name: true, areas: { select: { cityId: true } }, priceList: true },
        })
      : null;
  const target = company
    ? {
        slug: company.slug,
        name: company.name,
        cityIds: company.areas.map((a) => a.cityId).filter((id) => cities.some((c) => c.id === id)),
        priceList: company.priceList,
      }
    : null;

  const today = todayInBelgrade();
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      {target && target.cityIds.length === 0 ? (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Firma {target.name} ne radi u gradovima u kojima trenutno primamo upite (Beograd, Novi
          Sad).
        </p>
      ) : null}
      <RequestForm
        cities={cities}
        services={services}
        target={target && target.cityIds.length ? target : null}
        stairs={stairs}
        today={today}
        maxDate={addDays(today, 180)}
        initialCityId={
          typeof grad === "string" ? cities.find((c) => c.slug === grad)?.id : undefined
        }
        initialServiceId={
          typeof usluga === "string" ? services.find((s) => s.slug === usluga)?.id : undefined
        }
      />
    </div>
  );
}
