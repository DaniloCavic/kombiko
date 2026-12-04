"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { referenceFromNumber } from "@/lib/payments";
import { quoteRsd } from "@/lib/plans";
import { requireCompanyMember } from "@/lib/permissions";
import { type ProformaInput, proformaSchema } from "@/lib/validation/billing";
import { nextInvoiceNumber } from "@/server/services/billing";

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
          where: { companyId, kind: "PROFORMA", status: "ISSUED" },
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
          select: { id: true },
        });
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
