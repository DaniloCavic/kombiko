import { Plus, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { VehicleStatusActions } from "@/components/vehicles/vehicle-status-actions";
import { db } from "@/lib/db";
import { publicFileUrl } from "@/lib/files";
import { formatDate, formatDateOnly } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { daysUntil, topUpRsd, vehicleLimit } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { type VehicleStatusKey, vehicleStatuses } from "@/lib/vehicle-status";
import { subscriptionView } from "@/server/services/billing";

export const metadata: Metadata = { title: "Vozila" };

export default async function VehiclesPage() {
  const { company } = await requireActiveCompany("/panel/vozila");
  const companyId = company.companyId;
  const [vehicles, view, pendingTopUp] = await Promise.all([
    db.vehicle.findMany({
      where: { companyId },
      orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
      include: { documents: { orderBy: { expiresAt: "asc" }, take: 1 } },
    }),
    subscriptionView(companyId),
    db.invoice.count({
      where: { companyId, kind: "PROFORMA", status: "ISSUED", topUpDays: { not: null } },
    }),
  ]);
  const limit = view ? vehicleLimit(view.state, view.billedVehicleCount) : null;
  const statuses = vehicleStatuses(vehicles, {
    status: view?.state.status ?? "TRIAL",
    limit,
  });
  let oneTopUp: number | null = null;
  if (view?.state.status === "ACTIVE" && view.currentPeriodEnd) {
    const plan = await db.plan.findUnique({
      where: { code: view.planCode },
      select: { pricePerVehicleRsd: true },
    });
    if (plan)
      oneTopUp = topUpRsd(1, plan.pricePerVehicleRsd, daysUntil(view.currentPeriodEnd, new Date()));
  }
  const paidUntil = view?.currentPeriodEnd ? formatDate(view.currentPeriodEnd) : null;
  const trialUntil = view ? formatDate(view.state.endsAt) : null;
  const label: Record<VehicleStatusKey, string> = {
    PAID: paidUntil ? `Aktivan – plaćen do ${paidUntil}` : "Aktivan",
    TRIAL:
      view?.state.status === "GRACE"
        ? "Aktivan – paket je istekao, produžite ga"
        : `Aktivan – probni period do ${trialUntil}`,
    UNPAID: "Aktivan, ali nije plaćen – ne možete slati ponude",
    WAITING: "Neaktivan – čeka doplatu",
    OFF: "Isključen",
    EXPIRED: "Paket je istekao",
  };
  const tone: Record<VehicleStatusKey, string> = {
    PAID: "bg-emerald-100 text-emerald-900",
    TRIAL: "bg-emerald-100 text-emerald-900",
    UNPAID: "bg-red-100 text-red-900",
    WAITING: "bg-amber-100 text-amber-900",
    OFF: "bg-muted text-muted-foreground",
    EXPIRED: "bg-red-100 text-red-900",
  };
  const counts = {
    active: vehicles.filter((v) => v.isActive).length,
  };

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Vozila</h1>
        <Button asChild>
          <Link href="/panel/vozila/novo">
            <Plus /> Dodaj vozilo
          </Link>
        </Button>
      </div>

      {view && vehicles.length > 0 ? (
        <div className="text-muted-foreground grid gap-1 text-sm">
          <p>
            Aktivno: <b className="text-foreground">{counts.active}</b>
            {limit !== null ? (
              <>
                {" "}
                · plaćeno mesta: <b className="text-foreground">{limit}</b>
                {paidUntil ? `, do ${paidUntil}` : ""}
              </>
            ) : null}
          </p>
          <p>
            Svi kombiji se plaćaju istog dana. Kombi dodat usred perioda doplaćuje se samo do kraja
            perioda.
          </p>
        </div>
      ) : null}

      {vehicles.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <Truck className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">Još nemate dodato vozilo.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {vehicles.map((v) => {
            const next = v.documents[0];
            const status = statuses[v.id];
            return (
              <li key={v.id} className="bg-card grid gap-3 rounded-xl border p-3">
                <Link href={`/panel/vozila/${v.id}`} className="group flex gap-3">
                  <div className="bg-muted size-20 shrink-0 overflow-hidden rounded-lg">
                    {v.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={publicFileUrl(v.photos[0])!}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <Truck className="text-muted-foreground m-auto mt-6 size-8" aria-hidden />
                    )}
                  </div>
                  <div className="grid min-w-0 content-start gap-1">
                    <p className="font-medium group-hover:underline">
                      {v.name}
                      {v.plate ? <span className="text-muted-foreground"> · {v.plate}</span> : null}
                    </p>
                    <span
                      className={cn(
                        "w-fit rounded-full px-2 py-0.5 text-xs font-medium",
                        tone[status],
                      )}
                    >
                      {label[status]}
                    </span>
                    <p className="text-muted-foreground text-sm">
                      {v.payloadKg.toLocaleString("sr-RS")} kg
                      {v.volumeM3 ? ` · ${v.volumeM3.toLocaleString("sr-RS")} m³` : ""}
                      {next ? ` · prvi rok: ${formatDateOnly(next.expiresAt)}` : ""}
                    </p>
                  </div>
                </Link>
                <VehicleStatusActions
                  companyId={companyId}
                  vehicleId={v.id}
                  status={status}
                  topUpRsd={oneTopUp}
                  topUpPending={pendingTopUp > 0}
                  canPay={company.role === "OWNER"}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
