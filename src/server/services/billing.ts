import "server-only";

import { db } from "@/lib/db";
import { getSubscriptionState, type SubscriptionState, vehicleLimit } from "@/lib/plans";
import { getSetting } from "@/lib/settings";

export type PaymentAccount = {
  recipientName: string;
  recipientAddress: string;
  accountNumber: string;
  pib?: string;
  mb?: string;
};

export async function getPaymentAccount(): Promise<PaymentAccount> {
  return getSetting<PaymentAccount>("paymentAccount", {
    recipientName: "",
    recipientAddress: "",
    accountNumber: "",
  });
}

export async function getGraceDays(): Promise<number> {
  return getSetting<number>("graceDays", 7);
}

/** Pretplata firme sa izračunatim stanjem (u realnom vremenu; cron upisuje isto u bazu). */
export async function subscriptionView(companyId: string, now: Date = new Date()) {
  const [sub, activeVehicles, graceDays] = await Promise.all([
    db.subscription.findUnique({
      where: { companyId },
      select: {
        status: true,
        planCode: true,
        trialEndsAt: true,
        currentPeriodEnd: true,
        billedVehicleCount: true,
      },
    }),
    db.vehicle.count({ where: { companyId, isActive: true } }),
    getGraceDays(),
  ]);
  if (!sub) return null;
  const state: SubscriptionState = getSubscriptionState(sub, now, graceDays);
  return { ...sub, state, activeVehicles };
}

/** Sledeći broj dokumenta za godinu: PR-2026-0001 (predračun) ili R-2026-0001 (račun). */
export async function nextInvoiceNumber(
  tx: Pick<typeof db, "invoice">,
  kind: "PROFORMA" | "INVOICE",
  now: Date,
): Promise<string> {
  const prefix = `${kind === "PROFORMA" ? "PR" : "R"}-${now.getUTCFullYear()}-`;
  const last = await tx.invoice.findFirst({
    where: { number: { startsWith: prefix } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const seq = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(seq).padStart(4, "0")}`;
}

/**
 * Mesta za kombije: koliko sme da bude aktivnih (null = bez ograničenja) i koliko ih je aktivno.
 * `unpaid` > 0 znači da firma ima više aktivnih kombija nego što je platila (npr. dodati pre potvrde uplate).
 */
export async function vehicleCapacity(companyId: string, now: Date = new Date()) {
  const view = await subscriptionView(companyId, now);
  const active = view?.activeVehicles ?? 0;
  const limit = view ? vehicleLimit(view.state, view.billedVehicleCount) : null;
  return { limit, active, unpaid: limit === null ? 0 : Math.max(0, active - limit), view };
}

/** Zašto firma trenutno ne može da šalje ponude (null = može). Poruka je za vlasnika. */
export async function offerBlockReason(companyId: string): Promise<string | null> {
  const [capacity, withPlates] = await Promise.all([
    vehicleCapacity(companyId),
    db.vehicle.count({ where: { companyId, isActive: true, plateKey: { not: null } } }),
  ]);
  if (capacity.view?.state.status === "EXPIRED")
    return "Paket je istekao. Produžite ga na stranici Paket da biste slali ponude.";
  if (withPlates === 0)
    return "Dodajte bar jedan aktivan kombi sa tablicama (Vozila) da biste dobijali upite i slali ponude.";
  if (capacity.unpaid > 0)
    return `Aktivno je ${capacity.active} kombija, a plaćeno ${capacity.limit}. Doplatite kombije na stranici Paket ili isključite višak.`;
  return null;
}
