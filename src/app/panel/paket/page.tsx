import { FileText } from "lucide-react";
import type { Metadata } from "next";

import { PlanPicker } from "@/components/billing/plan-picker";
import { SubscriptionStatusCard } from "@/components/billing/subscription-status";
import { db } from "@/lib/db";
import { formatDate, formatRsd } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { PLAN_LABELS, type PlanCode } from "@/lib/plans";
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
  const [view, plans, invoices] = await Promise.all([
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
        createdAt: true,
      },
    }),
  ]);
  if (!view) return <p>Firma nema pretplatu. Javite nam se.</p>;
  const pending = invoices.find((i) => i.kind === "PROFORMA" && i.status === "ISSUED");

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Paket</h1>
      <SubscriptionStatusCard view={view} />

      {pending ? (
        <section className="grid gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <p className="font-semibold">
            Predračun {pending.number} čeka uplatu ({formatRsd(pending.amountRsd)})
          </p>
          <p>
            Uplatite po predračunu (IPS QR kod možete skenirati u m-banking aplikaciji). Paket se
            produžava kad uplata stigne, obično za 1–2 radna dana.
          </p>
          <a
            href={`/api/pdf/predracun/${pending.id}`}
            target="_blank"
            rel="noreferrer"
            className="text-brand inline-flex w-fit items-center gap-1 font-medium underline"
          >
            <FileText className="size-4" aria-hidden /> Otvori predračun
          </a>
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
                      · {PLAN_LABELS[i.planCode]}, {i.months} mes. · {formatDate(i.createdAt)}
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
                      {i.kind === "INVOICE" ? "Izdat" : STATUS_TEXT[i.status]}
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
