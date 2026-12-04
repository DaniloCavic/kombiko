"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { db } from "@/lib/db";
import { isCompanyPublicKey } from "@/lib/files";
import {
  ACTIVE_COMPANY_COOKIE,
  getDriverMembership,
  requireCompanyMember,
  requireUser,
} from "@/lib/permissions";
import { hasFeature } from "@/lib/plans";
import {
  type CompanyBasicsInput,
  companyBasicsSchema,
  type CompanyContactInput,
  companyContactSchema,
  type CompanyServicesInput,
  companyServicesSchema,
  type NewCompanyInput,
  newCompanySchema,
} from "@/lib/validation/company";
import { normalizePhone } from "@/lib/validation/phone";
import { nearestCity } from "@/lib/coverage";
import { createCompanyWithSubscription, notifyAdminIfReady } from "@/server/services/company";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const ACTIVE_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

/** Bira aktivnu firmu u panelu (za korisnike sa više firmi). */
export async function setActiveCompany(companyId: string): Promise<void> {
  const id = z.uuid().parse(companyId);
  await requireCompanyMember(id);
  (await cookies()).set(ACTIVE_COMPANY_COOKIE, id, ACTIVE_COOKIE_OPTIONS);
}

/** Nova firma za prijavljenog korisnika (vlasnik može imati više firmi). */
export async function createCompany(input: NewCompanyInput): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  // Nalog vozača ne može da otvori firmu (firma se registruje posebnim nalogom vlasnika).
  if ((await getDriverMembership(user.id))?.role === "DRIVER") {
    return { ok: false, error: "Nalog vozača ne može da registruje firmu." };
  }
  const parsed = newCompanySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  try {
    const company = await createCompanyWithSubscription({
      userId: user.id,
      name: parsed.data.companyName,
      cityId: parsed.data.cityId,
      phone: normalizePhone(parsed.data.phone)!,
      email: user.email,
      pib: parsed.data.pib,
      mb: parsed.data.mb,
    });
    (await cookies()).set(ACTIVE_COMPANY_COOKIE, company.id, ACTIVE_COOKIE_OPTIONS);
    revalidatePath("/panel", "layout");
    return { ok: true, data: { id: company.id } };
  } catch (e) {
    console.error("[company] create failed:", e);
    return { ok: false, error: GENERIC_ERROR };
  }
}

/** Pomera onboarding na sledeći korak (nikad unazad). */
async function advanceOnboarding(companyId: string, step: number) {
  await db.company.updateMany({
    where: { id: companyId, onboardingStep: { lt: step } },
    data: { onboardingStep: step },
  });
}

function checkKeys(companyId: string, keys: (string | null | undefined)[]): boolean {
  return keys.every((k) => !k || isCompanyPublicKey(k, companyId));
}

/** Onboarding korak 1 / profil: logo, naslovna slika, opis, radno vreme. */
export async function saveCompanyBasics(
  companyId: string,
  input: CompanyBasicsInput,
  options?: { onboarding?: boolean },
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = companyBasicsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (!checkKeys(companyId, [d.logoKey, d.coverKey])) return { ok: false, error: GENERIC_ERROR };

  await db.company.update({
    where: { id: companyId },
    data: {
      logoUrl: d.logoKey,
      coverUrl: d.coverKey,
      description: d.description,
    },
  });
  if (options?.onboarding) await advanceOnboarding(companyId, 1);
  revalidatePath("/panel", "layout");
  return { ok: true };
}

/** Onboarding korak 2 / profil: adresa baze, koliko daleko ide, usluge, šta prevozimo. */
export async function saveCompanyServices(
  companyId: string,
  input: CompanyServicesInput,
  options?: { onboarding?: boolean },
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = companyServicesSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;

  // Samo aktivne usluge; ugašene (npr. „Bela tehnika“) se tiho izbacuju umesto greške.
  const active = await db.serviceType.findMany({
    where: { id: { in: d.serviceIds }, isActive: true },
    select: { id: true },
  });
  const serviceIds = active.map((s) => s.id);
  if (serviceIds.length === 0) {
    return {
      ok: false,
      error: "Izaberite bar jednu uslugu.",
      fieldErrors: { serviceIds: "Izaberite bar jednu uslugu." },
    };
  }

  // Grad firme (za SEO stranice i spisak po gradu) = najbliži grad adresi baze.
  const cities = await db.city.findMany({
    where: { isActive: true },
    select: { id: true, lat: true, lng: true },
  });
  const city = nearestCity({ lat: d.baseLat, lng: d.baseLng }, cities);

  await db.$transaction([
    db.companyService.deleteMany({ where: { companyId } }),
    db.companyService.createMany({
      data: serviceIds.map((serviceTypeId) => ({ companyId, serviceTypeId })),
    }),
    db.company.update({
      where: { id: companyId },
      data: {
        baseAddress: d.baseAddress,
        baseLat: d.baseLat,
        baseLng: d.baseLng,
        ...(city ? { cityId: city.id } : {}),
        cargoCapabilities: [...new Set(d.cargoCapabilities)],
        serviceRadiusKm: d.serviceRadiusKm,
        otherServices: d.otherServices || null,
      },
    }),
  ]);
  if (options?.onboarding) await advanceOnboarding(companyId, 2);
  revalidatePath("/panel", "layout");
  return { ok: true };
}

/** Profil: naziv, telefoni, email, PIB, MB (grad se određuje iz adrese baze). */
export async function saveCompanyContact(
  companyId: string,
  input: CompanyContactInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = companyContactSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  await db.company.update({
    where: { id: companyId },
    data: {
      name: d.name,
      phone: normalizePhone(d.phone)!,
      extraPhones: d.extraPhones.map((p) => normalizePhone(p)!),
      email: d.email.toLowerCase(),
      pib: d.pib,
      mb: d.mb,
    },
  });
  revalidatePath("/panel", "layout");
  return { ok: true };
}

/** Galerija: do 10 slika, a sa Pro funkcijom `gallery_30` do 30. */
export async function saveCompanyGallery(
  companyId: string,
  gallery: string[],
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const keys = z.array(z.string().max(300)).max(30).safeParse(gallery);
  if (!keys.success || !checkKeys(companyId, keys.data)) return { ok: false, error: GENERIC_ERROR };

  const subscription = await db.subscription.findUnique({
    where: { companyId },
    select: { planCode: true, status: true },
  });
  const limit = hasFeature(subscription, "gallery_30") ? 30 : 10;
  if (keys.data.length > limit) {
    return {
      ok: false,
      error:
        limit === 10
          ? "U Osnovnom paketu galerija ima do 10 slika. Pro paket dozvoljava 30."
          : "Galerija može imati najviše 30 slika.",
    };
  }
  await db.company.update({ where: { id: companyId }, data: { gallery: keys.data } });
  revalidatePath("/panel", "layout");
  return { ok: true };
}

/** Posle odbijanja: firma ispravi profil i šalje ga ponovo adminu. */
export async function resubmitCompany(companyId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  await db.company.update({ where: { id: companyId }, data: { rejectReason: null } });
  await db.notificationLog.deleteMany({
    where: { template: "admin_company_pending", entityId: companyId },
  });
  await notifyAdminIfReady(companyId);
  revalidatePath("/panel", "layout");
  return { ok: true };
}

/** Onboarding korak 4 bez cenovnika: „Cenu dajem po upitu“ (SPEC 12, cenovnik je opcion). */
export async function skipPriceList(companyId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  await advanceOnboarding(companyId, 4);
  await notifyAdminIfReady(companyId);
  revalidatePath("/panel", "layout");
  return { ok: true };
}
