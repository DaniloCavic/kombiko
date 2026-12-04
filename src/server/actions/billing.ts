"use server";

import { revalidatePath } from "next/cache";
import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { ProformaIssuedEmail } from "@/lib/email/templates/billing";
import { appUrl } from "@/lib/env";
import { formatRsd } from "@/lib/format";
import { referenceFromNumber } from "@/lib/payments";
import { daysUntil, quoteRsd, topUpRsd } from "@/lib/plans";
import { requireCompanyMember } from "@/lib/permissions";
import {
  type ProformaInput,
  proformaSchema,
  type TopUpInput,
  topUpSchema,
} from "@/lib/validation/billing";
import { nextInvoiceNumber, vehicleCapacity } from "@/server/services/billing";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

/**
 * F13: firma izdaje predračun za paket i period. Cena = aktivna vozila (najmanje 1) × cena × meseci.
 * Raniji neplaćeni predračuni se poništavaju, da admin potvrđuje samo poslednji.
 */
export async function createProforma(
  companyId: string,
  input: ProformaInput,
): Promise<ActionResult<{ id: string }>> {
  await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const parsed = proformaSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { planCode, months } = parsed.data;

  const [plan, vehicleCount] = await Promise.all([
    db.plan.findUnique({ where: { code: planCode }, select: { pricePerVehicleRsd: true } }),
    db.vehicle.count({ where: { companyId, isActive: true } }),
  ]);
  if (!plan) return { ok: false, error: GENERIC_ERROR };
  const vehicles = Math.max(1, vehicleCount);
  const now = new Date();

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const invoice = await db.$transaction(async (tx) => {
        await tx.invoice.updateMany({
          where: { companyId, kind: "PROFORMA", status: "ISSUED", topUpDays: null },
          data: { status: "CANCELLED" },
        });
        const number = await nextInvoiceNumber(tx, "PROFORMA", now);
        return tx.invoice.create({
          data: {
            companyId,
            number,
            kind: "PROFORMA",
            planCode,
            months,
            vehicleCount: vehicles,
            pricePerVehicleRsd: plan.pricePerVehicleRsd,
            amountRsd: quoteRsd(vehicles, plan.pricePerVehicleRsd, months),
            referenceNumber: referenceFromNumber(number),
          },
          select: {
            id: true,
            number: true,
            amountRsd: true,
            referenceNumber: true,
            company: { select: { email: true } },
          },
        });
      });
      await sendEmail({
        to: invoice.company.email,
        subject: `Predračun ${invoice.number} – Kombiko`,
        template: "proforma_issued",
        entityId: invoice.id,
        once: true,
        react: createElement(ProformaIssuedEmail, {
          number: invoice.number,
          amountText: formatRsd(invoice.amountRsd),
          reference: invoice.referenceNumber,
          url: `${appUrl()}/api/pdf/predracun/${invoice.id}`,
          appUrl: appUrl(),
        }),
      });
      revalidatePath("/panel/paket");
      revalidatePath("/admin/pretplate");
      return { ok: true, data: { id: invoice.id } };
    } catch (e) {
      // Dva predračuna u istoj sekundi mogu dobiti isti broj – pokušaj ponovo.
      if ((e as { code?: string }).code === "P2002") continue;
      console.error("[billing] proforma failed:", e);
      return { ok: false, error: GENERIC_ERROR };
    }
  }
  return { ok: false, error: GENERIC_ERROR };
}

/**
 * Doplata za dodatne kombije u plaćenom periodu (odluka 4.12.2026.): kombiji × cena × dana do kraja
 * perioda / 30. Posle uplate raste broj plaćenih mesta; sledeći redovni predračun obuhvata sve kombije.
 */
export async function createTopUpProforma(
  companyId: string,
  input: TopUpInput,
): Promise<ActionResult<{ id: string }>> {
  await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const parsed = topUpSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { vehicles } = parsed.data;

  const now = new Date();
  const { view } = await vehicleCapacity(companyId, now);
  if (!view || view.state.status !== "ACTIVE" || !view.currentPeriodEnd) {
    return {
      ok: false,
      error: "Doplata važi samo za plaćen paket. Izdajte redovan predračun za sve kombije.",
    };
  }
  const plan = await db.plan.findUnique({
    where: { code: view.planCode },
    select: { pricePerVehicleRsd: true },
  });
  if (!plan) return { ok: false, error: GENERIC_ERROR };
  const days = daysUntil(view.currentPeriodEnd, now);
  const periodEnd = view.currentPeriodEnd;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const invoice = await db.$transaction(async (tx) => {
        await tx.invoice.updateMany({
          where: { companyId, kind: "PROFORMA", status: "ISSUED", topUpDays: { not: null } },
          data: { status: "CANCELLED" },
        });
        const number = await nextInvoiceNumber(tx, "PROFORMA", now);
        return tx.invoice.create({
          data: {
            companyId,
            number,
            kind: "PROFORMA",
            planCode: view.planCode,
            months: 0,
            topUpDays: days,
            periodEnd,
            vehicleCount: vehicles,
            pricePerVehicleRsd: plan.pricePerVehicleRsd,
            amountRsd: topUpRsd(vehicles, plan.pricePerVehicleRsd, days),
            referenceNumber: referenceFromNumber(number),
          },
          select: {
            id: true,
            number: true,
            amountRsd: true,
            referenceNumber: true,
            company: { select: { email: true } },
          },
        });
      });
      await sendEmail({
        to: invoice.company.email,
        subject: `Predračun ${invoice.number} – Kombiko`,
        template: "proforma_issued",
        entityId: invoice.id,
        once: true,
        react: createElement(ProformaIssuedEmail, {
          number: invoice.number,
          amountText: formatRsd(invoice.amountRsd),
          reference: invoice.referenceNumber,
          url: `${appUrl()}/api/pdf/predracun/${invoice.id}`,
          appUrl: appUrl(),
        }),
      });
      revalidatePath("/panel/paket");
      revalidatePath("/admin/pretplate");
      return { ok: true, data: { id: invoice.id } };
    } catch (e) {
      if ((e as { code?: string }).code === "P2002") continue;
      console.error("[billing] top-up failed:", e);
      return { ok: false, error: GENERIC_ERROR };
    }
  }
  return { ok: false, error: GENERIC_ERROR };
}
