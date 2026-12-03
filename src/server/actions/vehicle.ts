"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { isCompanyPublicKey } from "@/lib/files";
import { fromDateInputValue } from "@/lib/format";
import { requireCompanyMember } from "@/lib/permissions";
import { notifyAdminIfReady } from "@/server/services/company";
import { mToCm, type VehicleInput, vehicleSchema } from "@/lib/validation/vehicle";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

function vehicleData(d: ReturnType<typeof vehicleSchema.parse>) {
  return {
    name: d.name,
    plate: d.plate,
    payloadKg: d.payloadKg,
    volumeM3: d.volumeM3 ?? null,
    lengthCm: mToCm(d.lengthM),
    widthCm: mToCm(d.widthM),
    heightCm: mToCm(d.heightM),
    bodyType: d.bodyType,
    hasLift: d.hasLift,
    isRefrigerated: d.isRefrigerated,

    isActive: d.isActive,
    photos: d.photos,
  };
}

function documentsData(d: ReturnType<typeof vehicleSchema.parse>) {
  return d.documents.map((doc) => ({
    type: doc.type,
    label: doc.type === "OTHER" ? (doc.label ?? null) : null,
    expiresAt: fromDateInputValue(doc.expiresAt),
  }));
}

export async function createVehicle(
  companyId: string,
  input: VehicleInput,
  options?: { onboarding?: boolean },
): Promise<ActionResult<{ id: string }>> {
  await requireCompanyMember(companyId);
  const parsed = vehicleSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!parsed.data.photos.every((k) => isCompanyPublicKey(k, companyId))) {
    return { ok: false, error: GENERIC_ERROR };
  }

  const vehicle = await db.vehicle.create({
    data: {
      companyId,
      ...vehicleData(parsed.data),
      documents: { create: documentsData(parsed.data) },
    },
    select: { id: true },
  });
  if (options?.onboarding) {
    await db.company.updateMany({
      where: { id: companyId, onboardingStep: { lt: 3 } },
      data: { onboardingStep: 3 },
    });
  }
  await notifyAdminIfReady(companyId);
  revalidatePath("/panel", "layout");
  return { ok: true, data: { id: vehicle.id } };
}

export async function updateVehicle(
  companyId: string,
  vehicleId: string,
  input: VehicleInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const existing = await db.vehicle.findFirst({
    where: { id: vehicleId, companyId },
    select: { id: true },
  });
  if (!existing) return { ok: false, error: "Vozilo nije pronađeno." };

  const parsed = vehicleSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!parsed.data.photos.every((k) => isCompanyPublicKey(k, companyId))) {
    return { ok: false, error: GENERIC_ERROR };
  }

  // Dokumenti: isti tip i datum ostaju (čuvaju podatke o poslatim podsetnicima), ostali se menjaju.
  const current = await db.vehicleDocument.findMany({ where: { vehicleId } });
  const wanted = documentsData(parsed.data);
  const sameDoc = (a: { type: string; label: string | null; expiresAt: Date }, b: typeof a) =>
    a.type === b.type &&
    (a.label ?? "") === (b.label ?? "") &&
    a.expiresAt.getTime() === b.expiresAt.getTime();
  const keep = current.filter((c) => wanted.some((w) => sameDoc(c, w)));
  const toCreate = wanted.filter((w) => !current.some((c) => sameDoc(c, w)));

  await db.$transaction([
    db.vehicle.update({ where: { id: vehicleId }, data: vehicleData(parsed.data) }),
    db.vehicleDocument.deleteMany({ where: { vehicleId, id: { notIn: keep.map((k) => k.id) } } }),
    db.vehicleDocument.createMany({ data: toCreate.map((d) => ({ ...d, vehicleId })) }),
  ]);
  revalidatePath("/panel", "layout");
  return { ok: true };
}

export async function deleteVehicle(companyId: string, vehicleId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const vehicle = await db.vehicle.findFirst({
    where: { id: vehicleId, companyId },
    select: { id: true, _count: { select: { jobs: true, expenses: true } } },
  });
  if (!vehicle) return { ok: false, error: "Vozilo nije pronađeno." };
  if (vehicle._count.jobs > 0 || vehicle._count.expenses > 0) {
    return {
      ok: false,
      error: "Vozilo ima poslove ili troškove pa ne može da se obriše. Označite ga kao neaktivno.",
    };
  }
  await db.vehicle.delete({ where: { id: vehicleId } });
  revalidatePath("/panel", "layout");
  return { ok: true };
}
