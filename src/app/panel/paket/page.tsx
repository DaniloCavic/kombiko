import { FileText } from "lucide-react";
import type { Metadata } from "next";

import { PlanPicker } from "@/components/billing/plan-picker";
import { TopUp } from "@/components/billing/top-up";
import { SubscriptionStatusCard } from "@/components/billing/subscription-status";
import { db } from "@/lib/db";
import { formatDate, formatRsd } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { daysUntil, PLAN_LABELS, type PlanCode, vehicleLimit } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { subscriptionView } from "@/server/services/billing";

export const metadata: Metadata = { title: "Paket" };

const PERKS: Record<PlanCode, string[]> = {
  BASIC: [
    "Profil, upiti, ponude i poslovi",
    "Kalendar, plan dana i PDF tovarni list",
    "Klijenti, vozila, troškovi i podsetnici",
  ],
  PRO: [
    "Sve iz Osnovnog paketa",
    "Prednost pri slanju upita",
    "Oznaka „Preporučeno“ i više mesto u listi",
    "Statistika po vozilu i izvoz u CSV",
    "PDF ponuda sa logom i galerija do 30 slika",
  ],
};

const STATUS_TEXT = { ISSUED: "Čeka uplatu", PAID: "Plaćen", CANCELLED: "Poništen" } as const;

/** F13: status paketa, izbor paketa i perioda, predračun, istorija predračuna i računa. */
export default async function PlanPage() {
  const { company } = await requireActiveCompany("/panel/paket");
  const companyId = company.companyId;
  const [view, plans, invoices, waitingVehicles] = await Promise.all([
    subscriptionView(companyId),
    db.plan.findMany({
      where: { isActive: true },
      orderBy: { pricePerVehicleRsd: "asc" },
      select: { code: true, pricePerVehicleRsd: true },
    }),
    db.invoice.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        number: true,
        kind: true,
        status: true,
        amountRsd: true,
        months: true,
        planCode: true,
        topUpDays: true,
        createdAt: true,
      },
    }),
    // Kombiji sačuvani kao neaktivni jer u paketu nije bilo mesta – čekaju doplatu.
    db.vehicle.count({ where: { companyId, isActive: false, plateKey: { not: null } } }),
  ]);
  if (!view) return <p>Firma nema pretplatu. Javite nam se.</p>;
  const pendingAll = invoices.filter((i) => i.kind === "PROFORMA" && i.status === "ISSUED");
  const pending = pendingAll.find((i) => i.topUpDays === null);
  const limit = vehicleLimit(view.state, view.billedVehicleCount);
  const unpaid = limit === null ? 0 : Math.max(0, view.activeVehicles - limit);
  const planPrice = plans.find((p) => p.code === view.planCode)?.pricePerVehicleRsd ?? 0;
  const topUpDays =
    view.state.status === "ACTIVE" && view.currentPeriodEnd
      ? daysUntil(view.currentPeriodEnd, new Date())
      : null;

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Paket</h1>
      <SubscriptionStatusCard view={view} />

      {pendingAll.map((p) => (
        <section
          key={p.id}
          className="grid gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm"
        >
          <p className="font-semibold">
            {p.topUpDays !== null ? "Doplata za kombije" : "Predračun"} {p.number} čeka uplatu (
            {formatRsd(p.amountRsd)})
          </p>
          <p>
            Uplatite po predračunu (IPS QR kod možete skenirati u m-banking aplikaciji).{" "}
            {p.topUpDays !== null
              ? "Kad uplata stigne, javljamo vam emailom i možete da uključite kombi."
              : "Paket se produžava kad uplata stigne, obično za 1–2 radna dana."}
          </p>
          <a
            href={`/api/pdf/predracun/${p.id}`}
            target="_blank"
            rel="noreferrer"
            className="text-brand inline-flex w-fit items-center gap-1 font-medium underline"
          >
            <FileText className="size-4" aria-hidden /> Otvori predračun
          </a>
        </section>
      ))}

      {topUpDays !== null && limit !== null ? (
        <section
          className={cn(
            "grid gap-3 rounded-xl border p-4",
            unpaid > 0 || waitingVehicles > 0 ? "border-amber-300 bg-amber-50" : "bg-card",
          )}
        >
          <h2 className="text-lg font-semibold">Dodatni kombiji</h2>
          <p className="text-sm">
            Plaćeno je <b>{limit}</b> {limit === 1 ? "mesto" : "mesta"} za kombije, aktivno je{" "}
            <b>{view.activeVehicles}</b>.
            {unpaid > 0
              ? ` ${unpaid} ${unpaid === 1 ? "kombi nije plaćen" : "kombija nisu plaćena"} – dok se ne doplate ili isključe, ne možete da šaljete ponude.`
              : waitingVehicles > 0
                ? waitingVehicles === 1
                  ? " 1 kombi čeka doplatu (sačuvan je kao neaktivan)."
                  : ` ${waitingVehicles} kombija čeka doplatu (sačuvani su kao neaktivni).`
                : ""}
          </p>
          <p className="text-muted-foreground text-sm">
            Novi kombi usred perioda doplaćujete samo za dane do kraja perioda ({topUpDays}{" "}
            {topUpDays === 1 ? "dan" : "dana"}, do {formatDate(view.currentPeriodEnd!)}). Od
            sledećeg perioda svi kombiji se plaćaju zajedno, jednim predračunom.
          </p>
          <TopUp
            companyId={companyId}
            pricePerVehicleRsd={planPrice}
            days={topUpDays}
            defaultVehicles={Math.max(1, unpaid, waitingVehicles)}
          />
        </section>
      ) : null}

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">{pending ? "Novi predračun" : "Produži paket"}</h2>
        <PlanPicker
          companyId={companyId}
          vehicles={view.activeVehicles}
          defaultPlan={view.status === "TRIAL" ? "PRO" : view.planCode}
          plans={plans.map((p) => ({
            code: p.code,
            name: PLAN_LABELS[p.code],
            pricePerVehicleRsd: p.pricePerVehicleRsd,
            perks: PERKS[p.code],
          }))}
        />
        {pending ? (
          <p className="text-muted-foreground text-xs">
            Novi predračun poništava prethodni neplaćeni.
          </p>
        ) : null}
      </section>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Predračuni i računi</h2>
        {invoices.length === 0 ? (
          <p className="text-muted-foreground text-sm">Još nema predračuna.</p>
        ) : (
          <ul className="grid gap-2">
            {invoices.map((i) => (
              <li key={i.id}>
                <a
                  href={`/api/pdf/predracun/${i.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-card hover:border-brand flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                >
                  <span>
                    <b>
                      {i.kind === "PROFORMA" ? "Predračun" : "Račun"} {i.number}
                    </b>{" "}
                    <span className="text-muted-foreground">
                      · {PLAN_LABELS[i.planCode]},{" "}
                      {i.topUpDays !== null ? `doplata ${i.topUpDays} d.` : `${i.months} mes.`} ·{" "}
                      {formatDate(i.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    {formatRsd(i.amountRsd)}
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs",
                        i.status === "PAID"
                          ? "bg-emerald-100 text-emerald-900"
                          : i.status === "ISSUED"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {STATUS_TEXT[i.status]}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
