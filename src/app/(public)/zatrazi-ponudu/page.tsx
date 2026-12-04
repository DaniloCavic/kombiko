import type { Metadata } from "next";

import { RequestForm } from "@/components/request/request-form";
import { db } from "@/lib/db";
import { addDays, formatRsd, toDateInputValue, todayInBelgrade } from "@/lib/format";
import { tripPriceLabel, tripWindowLabel } from "@/lib/return-trips";
import { averagePriceListsFor, liveCompanyWhere, stairsFactors } from "@/server/services/estimate";

export const metadata: Metadata = {
  title: "Zatraži ponudu za kombi prevoz",
  description:
    "Opišite selidbu ili prevoz za 3 minuta, bez registracije. Odmah vidite okvirnu cenu, a ponude firmi stižu emailom.",
};

export default async function RequestPage({ searchParams }: PageProps<"/zatrazi-ponudu">) {
  const { firma, firme, grad, usluga, datum, tura } = await searchParams;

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

  // Firme izabrane u pretrazi („Dodaj u upit“): ?firme=slug1,slug2 (najviše 10).
  const pickedSlugs =
    !target && typeof firme === "string"
      ? [...new Set(firme.split(","))].filter((x) => /^[a-z0-9-]{1,80}$/.test(x)).slice(0, 10)
      : [];
  const picked = pickedSlugs.length
    ? await db.company.findMany({
        where: { slug: { in: pickedSlugs }, ...liveCompanyWhere },
        select: { slug: true, name: true },
      })
    : [];

  // Upit za praznu turu (?tura=id): samo otvorena tura firme koja se vidi javno.
  const tripRow =
    typeof tura === "string" && /^[0-9a-f-]{36}$/.test(tura)
      ? await db.returnTrip.findFirst({
          where: { id: tura, status: "OPEN", company: liveCompanyWhere },
          include: { company: { select: { name: true } } },
        })
      : null;
  const trip = tripRow
    ? {
        id: tripRow.id,
        companyName: tripRow.company.name,
        route: `${tripRow.fromName} → ${tripRow.toName}`,
        when: tripWindowLabel(
          toDateInputValue(tripRow.departFrom),
          toDateInputValue(tripRow.departTo),
        ),
        price: tripPriceLabel(tripRow, formatRsd),
      }
    : null;

  const today = todayInBelgrade();
  const initialDate =
    typeof datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(datum) && datum >= today
      ? datum
      : undefined;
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
        initialDate={initialDate}
        picked={trip ? [] : picked}
        trip={trip}
        initialServiceId={
          typeof usluga === "string" ? services.find((s) => s.slug === usluga)?.id : undefined
        }
      />
    </div>
  );
}
