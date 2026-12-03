import "server-only";

import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { AdminCompanyPendingEmail } from "@/lib/email/templates/company-review";
import { appUrl } from "@/lib/env";
import { initialSubscription } from "@/lib/plans";
import { getSetting } from "@/lib/settings";
import { uniqueSlug } from "@/lib/slug";

export type NewCompanyData = {
  userId: string;
  name: string;
  cityId: string;
  phone: string; // već normalizovan (+381…)
  email: string;
  pib: string | null;
  mb: string | null;
};

/**
 * Pravi firmu (PENDING), vlasnika i pretplatu (F1). Probni period se daje jednom po PIB-u
 * ili telefonu (TrialClaim); ako je već iskorišćen, pretplata je odmah EXPIRED.
 */
export async function createCompanyWithSubscription(data: NewCompanyData) {
  const trialDays = await getSetting<number>("trialDays", 30);

  return db.$transaction(async (tx) => {
    const city = await tx.city.findUnique({ where: { id: data.cityId }, select: { id: true } });
    if (!city) throw new Error("City not found");

    const claim = await tx.trialClaim.findFirst({
      where: { OR: [{ phone: data.phone }, ...(data.pib ? [{ pib: data.pib }] : [])] },
      select: { id: true },
    });

    const slug = await uniqueSlug(data.name, async (s) =>
      Boolean(await tx.company.findUnique({ where: { slug: s }, select: { id: true } })),
    );

    // Nova firma ima sve usluge unapred uključene (SPEC 12); isključuje ono što ne radi.
    const services = await tx.serviceType.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    const sub = initialSubscription({
      trialAlreadyClaimed: Boolean(claim),
      now: new Date(),
      trialDays,
    });

    const company = await tx.company.create({
      data: {
        name: data.name,
        slug,
        phone: data.phone,
        email: data.email,
        cityId: data.cityId,
        pib: data.pib,
        mb: data.mb,
        members: { create: { userId: data.userId, role: "OWNER" } },
        services: { create: services.map((s) => ({ serviceTypeId: s.id })) },
        subscription: {
          create: { status: sub.status, planCode: sub.planCode, trialEndsAt: sub.trialEndsAt },
        },
      },
      select: { id: true, slug: true },
    });

    if (!claim) {
      await tx.trialClaim.create({
        data: { phone: data.phone, pib: data.pib, companyId: company.id },
      });
    }

    return { ...company, trialGranted: !claim };
  });
}

/** Da li firma ima sve što treba da ide adminu na odobrenje (F2: vozilo i cenovnik). */
export async function isReadyForReview(companyId: string): Promise<boolean> {
  // Cenovnik je opcion (SPEC 12): dovoljno je vozilo.
  return (await db.vehicle.count({ where: { companyId } })) > 0;
}

/** Kad firma ima vozilo i cenovnik i završen onboarding, admin dobija email (jednom). */
export async function notifyAdminIfReady(companyId: string): Promise<void> {
  const company = await db.company.findUnique({
    where: { id: companyId },
    select: {
      name: true,
      status: true,
      onboardingStep: true,
      rejectReason: true,
      city: { select: { name: true } },
    },
  });
  if (
    !company ||
    company.status !== "PENDING" ||
    company.onboardingStep < 4 ||
    company.rejectReason
  )
    return;
  if (!(await isReadyForReview(companyId))) return;
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;
  await sendEmail({
    to: adminEmail,
    subject: `Nova firma čeka odobrenje: ${company.name}`,
    template: "admin_company_pending",
    entityId: companyId,
    once: true,
    react: createElement(AdminCompanyPendingEmail, {
      companyName: company.name,
      cityName: company.city.name,
      adminUrl: `${appUrl()}/admin/firme/${companyId}`,
      appUrl: appUrl(),
    }),
  });
}
