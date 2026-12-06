"use server";

import { createHash, randomBytes } from "node:crypto";

import { headers } from "next/headers";
import { createElement } from "react";

import { companyBase, coversAny } from "@/lib/coverage";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { RequestReceivedEmail } from "@/lib/email/templates/request-received";
import { appUrl } from "@/lib/env";
import {
  formatDateOnly,
  formatRsd,
  fromDateInputValue,
  todayInBelgrade,
  toDateInputValue,
  addDays,
} from "@/lib/format";
import { matchesTrip, tripPrice, type TripPrice } from "@/lib/return-trips";
import { allWithinRadius, type LatLng } from "@/lib/geo";
import { routeDistanceKm } from "@/lib/geo-server";
import {
  calculatePrice,
  isWeekendOrNight,
  kmOutsideCity,
  type PriceList,
  priceRange,
} from "@/lib/pricing";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { needsStairs } from "@/lib/request-address";
import { verifyTurnstile } from "@/lib/turnstile";
import { isDraftPhotoKey, type RequestInput, requestSchema } from "@/lib/validation/request";
import { normalizePhone } from "@/lib/validation/phone";
import { dispatchRequest } from "@/server/services/dispatch";
import { averagePriceList, liveCompanyWhere, stairsFactors } from "@/server/services/estimate";
import { isPhoneBlocked } from "@/server/services/reputation";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const ipLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 });
const MAX_REQUESTS_PER_PHONE_PER_DAY = 3;

/**
 * Slanje upita (K4). Provere: Turnstile, limit po IP-u, najviše 3 upita dnevno po telefonu,
 * pilot grad, slike samo iz ovog nacrta. Ruta i okvirna cena se računaju ponovo na serveru.
 * Slanje firmama (izbor firmi) je u Sprintu 3.
 */
export async function submitRequest(input: RequestInput): Promise<ActionResult<{ token: string }>> {
  const h = await headers();
  const ip = clientIp(h);
  if (!ipLimiter.check(ip).ok) {
    return { ok: false, error: "Previše upita sa ove mreže. Pokušajte ponovo za sat vremena." };
  }

  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;

  if (!(await verifyTurnstile(d.turnstileToken, ip))) {
    return {
      ok: false,
      error: "Provera da niste robot nije uspela. Osvežite stranicu i pokušajte ponovo.",
    };
  }

  const today = todayInBelgrade();
  if (d.date < today || d.date > addDays(today, 180)) {
    return {
      ok: false,
      error: "Datum mora biti od danas do 6 meseci unapred.",
      fieldErrors: { date: "Izaberite drugi datum." },
    };
  }

  const [city, service] = await Promise.all([
    db.city.findFirst({
      where: { id: d.cityId, isActive: true },
      select: { id: true, name: true, lat: true, lng: true, radiusKm: true },
    }),
    db.serviceType.findFirst({
      where: { id: d.serviceTypeId, isActive: true },
      select: { id: true, name: true },
    }),
  ]);
  if (!city || !service) return { ok: false, error: GENERIC_ERROR };
  const phone = normalizePhone(d.customerPhone)!;
  const recent = await db.request.count({
    where: { customerPhone: phone, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
  if (recent >= MAX_REQUESTS_PER_PHONE_PER_DAY) {
    return {
      ok: false,
      error:
        "Sa ovim brojem telefona danas su već poslata 3 upita. Pokušajte sutra ili nas kontaktirajte.",
    };
  }

  // F7: broj sa kojim je klijent 2 puta „nije bio na adresi“ ili otkazao u poslednji čas se blokira.
  if (await isPhoneBlocked(phone)) {
    return {
      ok: false,
      error:
        "Sa ovog broja trenutno ne može da se pošalje upit jer su firme prijavile neodržane dogovore. Ako mislite da je greška, pišite nam preko stranice Kontakt.",
    };
  }

  if (!d.photos.every((p) => isDraftPhotoKey(p.key, d.draftId)))
    return { ok: false, error: GENERIC_ERROR };

  // Ruta: adrese bez koordinata (servis za adrese nije odgovorio) računaju se od centra grada.
  const center: LatLng = { lat: city.lat, lng: city.lng };
  const points = d.addresses.map((a) =>
    a.lat !== null && a.lng !== null ? { lat: a.lat, lng: a.lng } : center,
  );
  const missingCoords = d.addresses.some((a) => a.lat === null || a.lng === null);

  // Upit sa prazne ture (F14): ide samo firmi te ture; preuzimanje, dostava i datum moraju odgovarati turi.
  let trip: (TripPrice & { id: string }) | null = null;
  let target: { id: string; priceList: PriceList | null } | null = null;
  if (d.returnTripId) {
    const row = await db.returnTrip.findFirst({
      where: { id: d.returnTripId, status: "OPEN", company: liveCompanyWhere },
      include: { company: { select: { id: true, priceList: true } } },
    });
    if (!row) {
      return {
        ok: false,
        error: "Ova prazna tura više nije dostupna. Pošaljite običan upit firmama u blizini.",
      };
    }
    const pickup = d.addresses[0];
    const dropoff = d.addresses[d.addresses.length - 1];
    const fits =
      pickup.lat !== null &&
      pickup.lng !== null &&
      dropoff.lat !== null &&
      dropoff.lng !== null &&
      matchesTrip(
        {
          from: { lat: row.fromLat, lng: row.fromLng },
          to: { lat: row.toLat, lng: row.toLng },
          departFrom: toDateInputValue(row.departFrom),
          departTo: toDateInputValue(row.departTo),
          maxDetourKm: row.maxDetourKm,
        },
        {
          pickup: { lat: pickup.lat, lng: pickup.lng },
          dropoff: { lat: dropoff.lat, lng: dropoff.lng },
          date: d.date,
          flexible: d.flexible,
        },
      );
    if (!fits) {
      return {
        ok: false,
        error: `Adrese ili datum ne odgovaraju turi ${row.fromName} → ${row.toName} (preuzimanje i dostava do ${row.maxDetourKm} km od rute, adrese izabrane sa liste). Izaberite „Ne, pošalji običan upit“ ili ispravite adrese.`,
      };
    }
    trip = row;
    target = { id: row.company.id, priceList: row.company.priceList };
  }

  // Upit za jednu firmu: preuzimanje ili dostava mora biti u njenom krugu rada (SPEC 12).
  if (!trip && d.targetCompanySlug) {
    const company = await db.company.findFirst({
      where: { slug: d.targetCompanySlug, ...liveCompanyWhere },
      select: {
        id: true,
        serviceRadiusKm: true,
        baseLat: true,
        baseLng: true,
        city: { select: { lat: true, lng: true } },
        priceList: true,
      },
    });
    if (!company) {
      return {
        ok: false,
        error: "Izabrana firma trenutno ne prima upite. Pošaljite upit firmama u blizini.",
      };
    }
    if (!coversAny({ base: companyBase(company), radiusKm: company.serviceRadiusKm }, points)) {
      return {
        ok: false,
        error: "Izabrana firma ne radi na ovoj relaciji. Pošaljite upit firmama u blizini.",
      };
    }
    target = { id: company.id, priceList: company.priceList };
  }
  // Upit za firme izabrane u pretrazi: ostaju samo one koje primaju upite i pokrivaju relaciju.
  let selectedIds: string[] = [];
  if (!target && d.selectedCompanySlugs.length) {
    const picked = await db.company.findMany({
      where: { slug: { in: d.selectedCompanySlugs }, ...liveCompanyWhere },
      select: {
        id: true,
        serviceRadiusKm: true,
        baseLat: true,
        baseLng: true,
        city: { select: { lat: true, lng: true } },
      },
    });
    selectedIds = picked
      .filter((c) => coversAny({ base: companyBase(c), radiusKm: c.serviceRadiusKm }, points))
      .map((c) => c.id);
    if (selectedIds.length === 0) {
      return {
        ok: false,
        error:
          "Izabrane firme ne rade na ovoj relaciji. Pošaljite upit svim firmama u blizini (korak „Slanje“).",
      };
    }
  }
  const route = await routeDistanceKm(points);
  const outside = allWithinRadius(points, center, city.radiusKm)
    ? 0
    : kmOutsideCity(route.km, city.radiusKm);

  const priceList = target?.priceList ?? (await averagePriceList(points[0]));
  const price = calculatePrice(
    priceList,
    {
      totalKm: route.km,
      kmOutsideCity: outside,
      workers: d.workers,
      addresses: d.addresses,
      assembly: d.needsAssembly,
      weekendOrNight: isWeekendOrNight(d.date, d.flexible ? null : d.timeFrom),
    },
    await stairsFactors(),
  );
  // Prazna tura: fiksna cena ture, ili cena po cenovniku firme umanjena za popust (SPEC 7).
  const range = trip
    ? { min: tripPrice(trip, price), max: tripPrice(trip, price) }
    : priceRange(price);

  const publicToken = randomBytes(24).toString("base64url");
  const secret = process.env.BETTER_AUTH_SECRET ?? "kombiko";

  let requestId: string;
  try {
    const created = await db.request.create({
      data: {
        publicToken,
        serviceTypeId: service.id,
        cityId: city.id,
        date: fromDateInputValue(d.date),
        timeFrom: d.flexible ? null : d.timeFrom,
        flexible: d.flexible,
        description: d.description || null,
        items: d.items.map((i) => ({
          key: i.key,
          qty: i.qty,
          attributes: i.attributes,
          note: i.note || null,
        })),
        valuablesNote: d.valuablesNote || null,
        workers: d.workers,
        needsAssembly: d.needsAssembly,
        needsPacking: d.needsPacking,
        customerName: d.customerName,
        customerPhone: phone,
        customerEmail: d.customerEmail.toLowerCase(),
        note: d.note || null,
        distanceKm: route.km,
        distanceIsEstimate: route.isEstimate || missingCoords,
        estimateMin: range.min,
        estimateMax: range.max,
        targetCompanyId: target?.id ?? null,
        selectedCompanyIds: selectedIds,
        returnTripId: trip?.id ?? null,
        consentAt: new Date(),
        ipHash: createHash("sha256").update(`${ip}|${secret}`).digest("hex").slice(0, 32),
        addresses: {
          create: d.addresses.map((a, position) => ({
            position,
            kind: a.kind,
            address: a.address,
            lat: a.lat,
            lng: a.lng,
            floor: a.floor,
            hasElevator: a.floor === 0 ? false : a.hasElevator,
            handover: a.handover,
            stairsType: needsStairs(a) ? a.stairsType : null,
            vanAccess: a.vanAccess,
            accessNote: a.accessNote || null,
            parkingDistanceM: a.parkingDistanceM,
          })),
        },
        photos: {
          create: d.photos.map((p, position) => ({
            key: p.key,
            position,
            category: p.category as "ACCESS" | "STAIRS" | "LARGE_ITEM" | "FRAGILE" | "OTHER",
            note: p.note || null,
          })),
        },
      },
      select: { id: true },
    });
    requestId = created.id;
  } catch (e) {
    console.error("[request] create failed:", e);
    return { ok: false, error: GENERIC_ERROR };
  }

  // Slanje firmama (Sprint 3). Greška ovde ne poništava upit – klijent ga ima, admin ga vidi.
  try {
    await dispatchRequest(requestId);
  } catch (e) {
    console.error("[request] dispatch failed:", e);
  }

  const customerEmail = d.customerEmail.toLowerCase();
  const hasAccount = !!(await db.user.findUnique({
    where: { email: customerEmail },
    select: { id: true },
  }));
  await sendEmail({
    to: customerEmail,
    subject: "Vaš upit je poslat – Kombiko",
    template: "request_received",
    entityId: publicToken,
    once: true,
    react: createElement(RequestReceivedEmail, {
      name: d.customerName.split(" ")[0],
      serviceName: service.name,
      cityName: city.name,
      dateText: d.flexible
        ? `${formatDateOnly(fromDateInputValue(d.date))} (fleksibilno)`
        : `${formatDateOnly(fromDateInputValue(d.date))} u ${d.timeFrom}`,
      estimateText:
        range.min === range.max
          ? `${formatRsd(range.min)} (cena prazne ture)`
          : `${formatRsd(range.min)} – ${formatRsd(range.max)}`,
      trackUrl: `${appUrl()}/upit/${publicToken}`,
      accountUrl: hasAccount
        ? null
        : `${appUrl()}/registracija?tip=klijent&email=${encodeURIComponent(customerEmail)}`,
      appUrl: appUrl(),
    }),
  });

  return { ok: true, data: { token: publicToken } };
}
