"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { addDays, fromDateInputValue, toDateInputValue, todayInBelgrade } from "@/lib/format";
import { requireCompanyMember } from "@/lib/permissions";
import { canReopen } from "@/lib/return-trips";
import { type ReturnTripInput, returnTripSchema } from "@/lib/validation/return-trip";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const idSchema = z.uuid();

function revalidate() {
  revalidatePath("/panel/ture");
  revalidatePath("/prazne-ture", "layout");
}

async function parse(companyId: string, input: ReturnTripInput) {
  const parsed = returnTripSchema.safeParse(input);
  if (!parsed.success) return { error: invalid(parsed.error) };
  const d = parsed.data;
  const today = todayInBelgrade();
  if (d.departFrom < today || d.departFrom > addDays(today, 120)) {
    return {
      error: {
        ok: false as const,
        error: "Polazak mora biti od danas do 4 meseca unapred.",
        fieldErrors: { departFrom: "Izaberite drugi datum." },
      },
    };
  }
  if (d.vehicleId) {
    const v = await db.vehicle.findFirst({
      where: { id: d.vehicleId, companyId },
      select: { id: true },
    });
    if (!v) return { error: { ok: false as const, error: GENERIC_ERROR } };
  }
  return {
    data: {
      fromName: d.from.name,
      fromLat: d.from.lat,
      fromLng: d.from.lng,
      toName: d.to.name,
      toLat: d.to.lat,
      toLng: d.to.lng,
      departFrom: fromDateInputValue(d.departFrom),
      departTo: fromDateInputValue(d.departTo),
      timeFrom: d.timeFrom || null,
      vehicleId: d.vehicleId,
      freeSpace: d.freeSpace,
      freeVolumeM3: d.freeSpace === "PARTIAL" ? d.freeVolumeM3 : null,
      maxDetourKm: d.maxDetourKm,
      priceType: d.priceType,
      fixedPrice: d.priceType === "FIXED" ? d.fixedPrice : null,
      discountPct: d.priceType === "DISCOUNT" ? d.discountPct : null,
      note: d.note || null,
    },
  };
}

/** F14: objava prazne ture (oba paketa). */
export async function createReturnTrip(
  companyId: string,
  input: ReturnTripInput,
): Promise<ActionResult<{ id: string }>> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  const p = await parse(companyId, input);
  if ("error" in p) return p.error as ActionResult<{ id: string }>;
  const trip = await db.returnTrip.create({ data: { companyId, ...p.data }, select: { id: true } });
  revalidate();
  return { ok: true, data: { id: trip.id } };
}

/** Izmena otvorene ture. */
export async function updateReturnTrip(
  companyId: string,
  tripId: string,
  input: ReturnTripInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  if (!idSchema.safeParse(tripId).success) return { ok: false, error: GENERIC_ERROR };
  const p = await parse(companyId, input);
  if ("error" in p) return p.error as ActionResult;
  const res = await db.returnTrip.updateMany({
    where: { id: tripId, companyId, status: "OPEN" },
    data: p.data,
  });
  if (res.count === 0)
    return { ok: false, error: "Menja se samo otvorena tura. Otvorite je ponovo pa izmenite." };
  revalidate();
  return { ok: true };
}

/** Otkazivanje ture (upiti koji su već stigli ostaju kod firme). */
export async function cancelReturnTrip(companyId: string, tripId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  if (!idSchema.safeParse(tripId).success) return { ok: false, error: GENERIC_ERROR };
  await db.returnTrip.updateMany({
    where: { id: tripId, companyId, status: { in: ["OPEN", "BOOKED"] } },
    data: { status: "CANCELLED" },
  });
  revalidate();
  return { ok: true };
}

/** Ponovno otvaranje: posle rezervacije (ima još mesta) ili otkazivanja, dok polazak nije prošao. */
export async function reopenReturnTrip(companyId: string, tripId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  if (!idSchema.safeParse(tripId).success) return { ok: false, error: GENERIC_ERROR };
  const trip = await db.returnTrip.findFirst({
    where: { id: tripId, companyId },
    select: { status: true, departTo: true },
  });
  if (
    !trip ||
    !canReopen(
      { status: trip.status, departTo: toDateInputValue(trip.departTo) },
      todayInBelgrade(),
    )
  ) {
    return { ok: false, error: "Ova tura ne može ponovo da se otvori (polazak je prošao)." };
  }
  await db.returnTrip.update({ where: { id: tripId }, data: { status: "OPEN" } });
  revalidate();
  return { ok: true };
}
