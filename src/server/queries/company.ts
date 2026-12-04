import "server-only";

import { suggestCapabilities } from "@/lib/cargo";
import { db } from "@/lib/db";

/** Sve što panel firme treba za profil, onboarding i formu usluga. */
export async function getCompanyForPanel(companyId: string) {
  const company = await db.company.findUniqueOrThrow({
    where: { id: companyId },
    include: {
      city: { select: { id: true, name: true, lat: true, lng: true } },
      services: { select: { serviceTypeId: true, serviceType: { select: { isActive: true } } } },

      vehicles: {
        orderBy: { createdAt: "asc" },
        include: { documents: { orderBy: { expiresAt: "asc" } } },
      },
      priceList: true,
      subscription: { select: { status: true, planCode: true, trialEndsAt: true } },
    },
  });
  return company;
}

export type PanelCompany = Awaited<ReturnType<typeof getCompanyForPanel>>;

export async function getCatalog() {
  const [services, cities] = await Promise.all([
    db.serviceType.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
    db.city.findMany({
      where: { isActive: true },
      orderBy: [{ isPilot: "desc" }, { name: "asc" }],
      select: { id: true, name: true, isPilot: true },
    }),
  ]);
  return { services, cities };
}

export function basicsInitial(c: PanelCompany) {
  return {
    logoKey: c.logoUrl,
    coverKey: c.coverUrl,
    description: c.description ?? "",
  };
}

export function servicesInitial(c: PanelCompany) {
  return {
    // samo aktivne usluge (ugašene se ne prikazuju u formi)
    serviceIds: c.services.filter((s) => s.serviceType.isActive).map((s) => s.serviceTypeId),
    otherServices: c.otherServices ?? "",
    baseAddress: c.baseAddress ?? "",
    // Bez adrese baze forma traži izbor sa liste (prazno polje ne prolazi proveru).
    baseLat: (c.baseLat ?? undefined) as number,
    baseLng: (c.baseLng ?? undefined) as number,
    serviceRadiusKm: c.serviceRadiusKm,
    cargoCapabilities: c.cargoCapabilities,
  };
}

export function suggestedCapabilities(c: PanelCompany) {
  return suggestCapabilities(c.vehicles);
}

export function priceListInitial(c: PanelCompany) {
  if (!c.priceList) return null;
  const { baseCity, perKm, workerPerHour, minPrice, perFloorNoLift, assemblyFee, weekendPct } =
    c.priceList;
  return { baseCity, perKm, workerPerHour, minPrice, perFloorNoLift, assemblyFee, weekendPct };
}
