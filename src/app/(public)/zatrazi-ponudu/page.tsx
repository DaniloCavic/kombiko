import type { Metadata } from "next";

import { RequestForm } from "@/components/request/request-form";
import { db } from "@/lib/db";
import { addDays, todayInBelgrade } from "@/lib/format";
import { averagePriceListsFor, liveCompanyWhere, stairsFactors } from "@/server/services/estimate";

export const metadata: Metadata = {
  title: "Zatraži ponudu za kombi prevoz",
  description:
    "Opišite selidbu ili prevoz za 3 minuta, bez registracije. Odmah vidite okvirnu cenu, a ponude firmi stižu emailom.",
};

export default async function RequestPage({ searchParams }: PageProps<"/zatrazi-ponudu">) {
  const { firma, grad, usluga } = await searchParams;

  // Upiti iz cele Srbije (SPEC 12): svi aktivni gradovi, pilot gradovi prvi.
  const [allCities, services, stairs] = await Promise.all([
    db.city.findMany({
      where: { isActive: true },
      orderBy: [{ isPilot: "desc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, lat: true, lng: true, radiusKm: true },
    }),
    db.serviceType.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    stairsFactors(),
  ]);
  const averages = await averagePriceListsFor(allCities);
  const cities = allCities.map((c, i) => ({ ...c, priceList: averages[i] }));

  const company =
    typeof firma === "string"
      ? await db.company.findFirst({
          where: { slug: firma, ...liveCompanyWhere },
          select: { slug: true, name: true, cityId: true, priceList: true },
        })
      : null;
  const target = company
    ? {
        slug: company.slug,
        name: company.name,
        baseCityId: company.cityId,
        priceList: company.priceList,
      }
    : null;

  const today = todayInBelgrade();
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <RequestForm
        cities={cities}
        services={services}
        target={target}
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
