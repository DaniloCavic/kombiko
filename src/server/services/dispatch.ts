import "server-only";

import { createElement } from "react";

import { requiredCapabilities } from "@/lib/cargo";
import { companyBase } from "@/lib/coverage";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { pushSafely, sendPushToCompanyStaff } from "@/lib/push";
import { NewRequestCompanyEmail, NoMatchAdminEmail } from "@/lib/email/templates/request-flow";
import { appUrl } from "@/lib/env";
import { formatDateOnly, formatRsd } from "@/lib/format";
import type { LatLng } from "@/lib/geo";
import { type MatchCandidate, selectRecipients } from "@/lib/matching";
import { hasFeature } from "@/lib/plans";
import { getSetting } from "@/lib/settings";

import { liveCompanyWhere } from "./estimate";

type StoredItem = { attributes?: string[] };

/** „Bulevar oslobođenja 30, Novi Sad → Futoška 10, Novi Sad“ (prva i poslednja adresa). */
export function routeText(addresses: { address: string }[]): string {
  if (addresses.length === 0) return "";
  if (addresses.length === 1) return addresses[0].address;
  return `${addresses[0].address} → ${addresses[addresses.length - 1].address}`;
}

export function dateText(r: { date: Date; flexible: boolean; timeFrom: string | null }): string {
  return r.flexible || !r.timeFrom
    ? `${formatDateOnly(r.date)} (fleksibilno)`
    : `${formatDateOnly(r.date)} u ${r.timeFrom}`;
}

/**
 * Šalje upit firmama (SPEC 7, Sprint 3): izabranoj firmi ili svim lokalnim firmama (plus udaljene do N) po pravilima iz matching.ts.
 * Pravi RequestRecipient i šalje email svakoj firmi. Vraća broj firmi.
 */
export async function dispatchRequest(requestId: string): Promise<number> {
  const request = await db.request.findUniqueOrThrow({
    where: { id: requestId },
    include: {
      city: { select: { lat: true, lng: true } },
      serviceType: { select: { name: true } },
      addresses: { orderBy: { position: "asc" } },
      returnTrip: { select: { fromName: true, toName: true } },
    },
  });

  const center: LatLng = { lat: request.city.lat, lng: request.city.lng };
  const points = request.addresses.map((a) =>
    a.lat !== null && a.lng !== null ? { lat: a.lat, lng: a.lng } : center,
  );
  const items = (request.items as StoredItem[] | null) ?? [];
  const caps = requiredCapabilities(items.flatMap((i) => i.attributes ?? []));

  let companyIds: string[];
  if (request.targetCompanyId) {
    companyIds = [request.targetCompanyId];
  } else if (request.selectedCompanyIds.length) {
    // Firme izabrane u pretrazi (provereno pri slanju upita).
    companyIds = request.selectedCompanyIds;
  } else {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const rows = await db.company.findMany({
      where: liveCompanyWhere,
      select: {
        id: true,
        serviceRadiusKm: true,
        cargoCapabilities: true,
        ratingAvg: true,
        ratingCount: true,
        baseLat: true,
        baseLng: true,
        city: { select: { lat: true, lng: true } },
        services: { select: { serviceTypeId: true } },
        subscription: { select: { status: true, planCode: true } },
        _count: {
          select: {
            vehicles: { where: { isActive: true } },
            recipients: { where: { createdAt: { gte: since } } },
          },
        },
      },
    });
    const candidates: MatchCandidate[] = rows.map((r) => ({
      id: r.id,
      base: companyBase(r),
      radiusKm: r.serviceRadiusKm,
      serviceIds: r.services.map((s) => s.serviceTypeId),
      capabilities: r.cargoCapabilities,
      hasActiveVehicle: r._count.vehicles > 0,
      priority: hasFeature(r.subscription, "priority_matching"),
      ratingAvg: r.ratingAvg,
      ratingCount: r.ratingCount,
      recentRequests24h: r._count.recipients,
      avgResponseMinutes: null, // v1: brzina odgovora se meri od Sprinta 5 (statistika)
    }));
    const max = await getSetting<number>("maxRecipientsPerRequest", 3);
    companyIds = selectRecipients(
      candidates,
      { points, serviceTypeId: request.serviceTypeId, requiredCapabilities: caps },
      max,
    );
  }

  const base = appUrl();
  const route = routeText(request.addresses);

  if (companyIds.length === 0) {
    const adminEmail = process.env.ADMIN_EMAIL;
    if (adminEmail) {
      await sendEmail({
        to: adminEmail,
        subject: `Upit bez firmi u blizini: ${request.serviceType.name}`,
        template: "admin_request_no_match",
        entityId: request.id,
        once: true,
        react: createElement(NoMatchAdminEmail, {
          serviceName: request.serviceType.name,
          route,
          url: `${base}/upit/${request.publicToken}`,
          appUrl: base,
        }),
      });
    }
    return 0;
  }

  await db.requestRecipient.createMany({
    data: companyIds.map((companyId) => ({ requestId: request.id, companyId })),
    skipDuplicates: true,
  });

  const companies = await db.company.findMany({
    where: { id: { in: companyIds } },
    select: { id: true, email: true },
  });
  const estimateText =
    request.estimateMin && request.estimateMax
      ? `${formatRsd(request.estimateMin)} – ${formatRsd(request.estimateMax)}`
      : null;
  for (const c of companies) {
    await pushSafely(
      sendPushToCompanyStaff(c.id, {
        title: request.returnTrip ? "Upit sa prazne ture" : "Novi upit",
        body: `${request.serviceType.name}, ${dateText(request)} · ${route}`,
        url: `/panel/upiti/${request.id}`,
        tag: `request-${request.id}`,
      }),
    );
    await sendEmail({
      to: c.email,
      subject: request.returnTrip
        ? `Upit sa prazne ture ${request.returnTrip.fromName} → ${request.returnTrip.toName}, ${formatDateOnly(request.date)}`
        : `Novi upit: ${request.serviceType.name}, ${formatDateOnly(request.date)}`,
      template: "new_request_company",
      entityId: `${request.id}:${c.id}`,
      once: true,
      react: createElement(NewRequestCompanyEmail, {
        serviceName: request.serviceType.name,
        route,
        dateText: dateText(request),
        estimateText,
        url: `${base}/panel/upiti/${request.id}`,
        appUrl: base,
      }),
    });
  }
  return companyIds.length;
}
