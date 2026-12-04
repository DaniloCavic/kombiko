import "server-only";

import { db } from "@/lib/db";
import { getSubscriptionState, type SubscriptionState } from "@/lib/plans";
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
