"use server";

import { revalidatePath } from "next/cache";
import { createElement } from "react";
import { z } from "zod";

import { db } from "@/lib/db";
import { PaymentConfirmedEmail, SubscriptionExtendedEmail } from "@/lib/email/templates/billing";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import { formatDate, formatRsd, plural } from "@/lib/format";
import { extendByDays, extendPeriodEnd, getSubscriptionState, PLAN_LABELS } from "@/lib/plans";
import { requireAdmin } from "@/lib/permissions";
import { referenceFromNumber } from "@/lib/payments";
import {
  type PaymentAccountInput,
  extendSchema,
  paymentAccountSchema,
} from "@/lib/validation/billing";
import { getGraceDays, nextInvoiceNumber } from "@/server/services/billing";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const idSchema = z.uuid();

function refresh() {
  revalidatePath("/admin/pretplate");
  revalidatePath("/panel", "layout");
}

/**
 * A3: admin potvrđuje uplatu po predračunu. Predračun → PAID, nastaje račun (R-…),
 * pretplata → ACTIVE sa izabranim paketom do novog kraja perioda; email firmi.
 */
export async function confirmPayment(proformaId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(proformaId).success) return { ok: false, error: GENERIC_ERROR };
  const now = new Date();
  const graceDays = await getGraceDays();

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const done = await db.$transaction(async (tx) => {
        const proforma = await tx.invoice.findFirst({
          where: { id: proformaId, kind: "PROFORMA", status: "ISSUED" },
          include: {
            company: { select: { email: true, subscription: true } },
          },
        });
        const sub = proforma?.company.subscription;
        if (!proforma || !sub) return null;
        const isTopUp = proforma.topUpDays !== null;
        // Doplata ne produžava period, samo dodaje plaćena mesta za kombije.
        const periodEnd = isTopUp
          ? (sub.currentPeriodEnd ?? proforma.periodEnd ?? now)
          : extendPeriodEnd(sub, proforma.months, now);
        // Uslovno ažuriranje: dva klika istovremeno ne mogu dvaput da produže paket.
        const claimed = await tx.invoice.updateMany({
          where: { id: proforma.id, status: "ISSUED" },
          data: { status: "PAID", paidAt: now },
        });
        if (claimed.count === 0) return null;
        const number = await nextInvoiceNumber(tx, "INVOICE", now);
        await tx.invoice.create({
          data: {
            companyId: proforma.companyId,
            number,
            kind: "INVOICE",
            planCode: proforma.planCode,
            months: proforma.months,
            vehicleCount: proforma.vehicleCount,
            pricePerVehicleRsd: proforma.pricePerVehicleRsd,
            amountRsd: proforma.amountRsd,
            referenceNumber: referenceFromNumber(number),
            proformaId: proforma.id,
            periodEnd,
            topUpDays: proforma.topUpDays,
            status: "PAID",
            paidAt: now,
          },
        });
        if (isTopUp) {
          await tx.subscription.update({
            where: { id: sub.id },
            data: { billedVehicleCount: { increment: proforma.vehicleCount } },
          });
          return { proforma, periodEnd, isTopUp };
        }
        const state = getSubscriptionState(
          { status: "ACTIVE", trialEndsAt: sub.trialEndsAt, currentPeriodEnd: periodEnd },
          now,
          graceDays,
        );
        await tx.subscription.update({
          where: { id: sub.id },
          data: {
            status: state.status,
            planCode: proforma.planCode,
            currentPeriodEnd: periodEnd,
            graceEndsAt: state.graceEndsAt,
            billedVehicleCount: proforma.vehicleCount,
            lastReminderDays: null,
          },
        });
        return { proforma, periodEnd, isTopUp };
      });
      if (!done) return { ok: false, error: "Predračun je već potvrđen ili poništen." };

      await sendEmail({
        to: done.proforma.company.email,
        subject: "Uplata je stigla – Kombiko",
        template: "payment_confirmed",
        entityId: done.proforma.id,
        once: true,
        react: createElement(PaymentConfirmedEmail, {
          topUpVehicles: done.isTopUp ? done.proforma.vehicleCount : null,
          planName: PLAN_LABELS[done.proforma.planCode],
          periodEndText: formatDate(done.periodEnd),
          amountText: formatRsd(done.proforma.amountRsd),
          url: `${appUrl()}/panel/paket`,
          appUrl: appUrl(),
        }),
      });
      refresh();
      return { ok: true };
    } catch (e) {
      if ((e as { code?: string }).code === "P2002") continue;
      console.error("[admin-billing] confirm failed:", e);
      return { ok: false, error: GENERIC_ERROR };
    }
  }
  return { ok: false, error: GENERIC_ERROR };
}

/** A3: poništavanje predračuna (npr. firma je izabrala pogrešan paket). */
export async function cancelProforma(proformaId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(proformaId).success) return { ok: false, error: GENERIC_ERROR };
  const r = await db.invoice.updateMany({
    where: { id: proformaId, kind: "PROFORMA", status: "ISSUED" },
    data: { status: "CANCELLED" },
  });
  if (r.count === 0) return { ok: false, error: "Predračun je već potvrđen ili poništen." };
  refresh();
  return { ok: true };
}

/** A3: ručno produženje ili poklon dana (npr. pilot, nadoknada zbog greške). */
export async function extendSubscription(
  companyId: string,
  input: { days: number; note?: string },
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(companyId).success) return { ok: false, error: GENERIC_ERROR };
  const parsed = extendSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { days, note } = parsed.data;

  const sub = await db.subscription.findUnique({
    where: { companyId },
    include: { company: { select: { email: true, status: true } } },
  });
  if (!sub) return { ok: false, error: GENERIC_ERROR };
  const now = new Date();
  const dates = extendByDays(sub, days, now);
  const state = getSubscriptionState({ ...dates, status: sub.status }, now, await getGraceDays());
  await db.subscription.update({
    where: { id: sub.id },
    data: {
      ...dates,
      status: state.status,
      graceEndsAt: state.graceEndsAt,
      lastReminderDays: null,
    },
  });

  if (sub.company.status === "ACTIVE") {
    await sendEmail({
      to: sub.company.email,
      subject: "Paket je produžen – Kombiko",
      template: "subscription_extended",
      entityId: `${sub.id}:${state.endsAt.toISOString()}`,
      once: true,
      react: createElement(SubscriptionExtendedEmail, {
        daysText: `${days} ${plural(days, ["dan", "dana", "dana"])}`,
        endsText: formatDate(state.endsAt),
        note,
        url: `${appUrl()}/panel/paket`,
        appUrl: appUrl(),
      }),
    });
  }
  refresh();
  return { ok: true };
}

/** A7: podaci za uplatu na predračunu (primalac, račun, PIB/MB). */
export async function savePaymentAccount(input: PaymentAccountInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = paymentAccountSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.setting.upsert({
    where: { key: "paymentAccount" },
    create: { key: "paymentAccount", value: parsed.data },
    update: { value: parsed.data },
  });
  revalidatePath("/admin/pretplate");
  return { ok: true };
}
