"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { isCompanyPublicKey } from "@/lib/files";
import { fromDateInputValue } from "@/lib/format";
import { requireCompanyMember } from "@/lib/permissions";
import { plateKey } from "@/lib/plates";
import { vehicleCapacity } from "@/server/services/billing";
import { notifyAdminIfReady } from "@/server/services/company";
import { mToCm, type VehicleInput, vehicleSchema } from "@/lib/validation/vehicle";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

function vehicleData(d: ReturnType<typeof vehicleSchema.parse>) {
  return {
    name: d.name,
    plate: d.plate,
    plateKey: plateKey(d.plate),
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

const PLATE_TAKEN =
  "Kombi sa ovim tablicama je već prijavljen na Kombiku. Ako je to Vaš kombi (npr. kupljen od druge firme), pišite nam preko stranice Kontakt.";

/** Tablice su jedinstvene u celoj aplikaciji (5B1). */
async function plateTaken(key: string | null, exceptVehicleId?: string) {
  if (!key) return false;
  const other = await db.vehicle.findFirst({
    where: { plateKey: key, ...(exceptVehicleId ? { id: { not: exceptVehicleId } } : {}) },
    select: { id: true },
  });
  return !!other;
}

const isUniqueError = (e: unknown) => (e as { code?: string }).code === "P2002";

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
): Promise<ActionResult<{ id: string; needsTopUp: boolean }>> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  const parsed = vehicleSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!parsed.data.photos.every((k) => isCompanyPublicKey(k, companyId))) {
    return { ok: false, error: GENERIC_ERROR };
  }
  const data = vehicleData(parsed.data);
  if (await plateTaken(data.plateKey)) {
    return { ok: false, error: PLATE_TAKEN, fieldErrors: { plate: "Tablice su već prijavljene." } };
  }
  // U plaćenom periodu kombi preko plaćenog broja čuva se kao neaktivan dok se ne doplati.
  const capacity = await vehicleCapacity(companyId);
  const needsTopUp = data.isActive && capacity.limit !== null && capacity.active >= capacity.limit;
  if (needsTopUp) data.isActive = false;

  let vehicle: { id: string };
  try {
    vehicle = await db.vehicle.create({
      data: { companyId, ...data, documents: { create: documentsData(parsed.data) } },
      select: { id: true },
    });
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, error: PLATE_TAKEN };
    throw e;
  }
  if (options?.onboarding) {
    await db.company.updateMany({
      where: { id: companyId, onboardingStep: { lt: 3 } },
      data: { onboardingStep: 3 },
    });
  }
  await notifyAdminIfReady(companyId);
  revalidatePath("/panel", "layout");
  return { ok: true, data: { id: vehicle.id, needsTopUp } };
}

export async function updateVehicle(
  companyId: string,
  vehicleId: string,
  input: VehicleInput,
): Promise<ActionResult<{ needsTopUp: boolean }>> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  const existing = await db.vehicle.findFirst({
    where: { id: vehicleId, companyId },
    select: { id: true, isActive: true },
  });
  if (!existing) return { ok: false, error: "Vozilo nije pronađeno." };

  const parsed = vehicleSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!parsed.data.photos.every((k) => isCompanyPublicKey(k, companyId))) {
    return { ok: false, error: GENERIC_ERROR };
  }

  const data = vehicleData(parsed.data);
  if (await plateTaken(data.plateKey, vehicleId)) {
    return { ok: false, error: PLATE_TAKEN, fieldErrors: { plate: "Tablice su već prijavljene." } };
  }
  if (data.isActive && !existing.isActive) {
    const capacity = await vehicleCapacity(companyId);
    if (capacity.limit !== null && capacity.active >= capacity.limit) {
      return {
        ok: false,
        error: `U paketu je plaćeno ${capacity.limit} ${capacity.limit === 1 ? "kombi" : "kombija"} i svi su aktivni. Doplatite dodatni kombi na stranici Paket ili isključite drugi kombi.`,
      };
    }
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

  // Novi datum dokumenta = novi podsetnici (30/7/1) – zato se menjani dokumenti prave iznova.
  try {
    await db.$transaction([
      db.vehicle.update({ where: { id: vehicleId }, data }),
      db.vehicleDocument.deleteMany({ where: { vehicleId, id: { notIn: keep.map((k) => k.id) } } }),
      db.vehicleDocument.createMany({ data: toCreate.map((d) => ({ ...d, vehicleId })) }),
    ]);
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, error: PLATE_TAKEN };
    throw e;
  }
  revalidatePath("/panel", "layout");
  return { ok: true, data: { needsTopUp: false } };
}

export async function deleteVehicle(companyId: string, vehicleId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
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

/** Uključi/isključi kombi sa stranice Vozila. Uključivanje poštuje broj plaćenih mesta. */
export async function setVehicleActive(
  companyId: string,
  vehicleId: string,
  active: boolean,
): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  const v = await db.vehicle.findFirst({
    where: { id: vehicleId, companyId },
    select: {
      isActive: true,
      plateKey: true,
      _count: { select: { jobs: { where: { status: "IN_PROGRESS" } } } },
    },
  });
  if (!v) return { ok: false, error: "Vozilo nije pronađeno." };
  if (v.isActive === active) return { ok: true };
  if (active) {
    if (!v.plateKey) return { ok: false, error: "Upišite tablice kombija pre uključivanja." };
    const capacity = await vehicleCapacity(companyId);
    if (capacity.limit !== null && capacity.active >= capacity.limit) {
      return {
        ok: false,
        error: "Nema slobodnog plaćenog mesta. Izdajte predračun za doplatu ovog kombija.",
      };
    }
  } else if (v._count.jobs > 0) {
    return { ok: false, error: "Kombi je trenutno na poslu. Isključite ga kad se posao završi." };
  }
  await db.vehicle.update({ where: { id: vehicleId }, data: { isActive: active } });
  revalidatePath("/panel", "layout");
  return { ok: true };
}
