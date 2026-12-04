import { ArrowRight, Plus, Route } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { TripActions } from "@/components/trips/trip-actions";
import { TRIP_STATUS_LABELS } from "@/components/trips/trip-status";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatRsd, plural, toDateInputValue, todayInBelgrade } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { canReopen, tripPriceLabel, tripWindowLabel } from "@/lib/return-trips";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Prazne ture" };

/** F14: prazne povratne ture firme. */
export default async function TripsPage() {
  const { company } = await requireActiveCompany("/panel/ture");
  const today = todayInBelgrade();
  const trips = await db.returnTrip.findMany({
    where: { companyId: company.companyId },
    orderBy: [{ departFrom: "desc" }],
    take: 100,
    include: {
      vehicle: { select: { name: true } },
      _count: { select: { requests: true } },
    },
  });
  const active = trips.filter((t) => t.status === "OPEN" || t.status === "BOOKED");
  const past = trips.filter((t) => !(t.status === "OPEN" || t.status === "BOOKED"));

  const list = (rows: typeof trips) => (
    <ul className="grid gap-3">
      {rows.map((t) => {
        const from = toDateInputValue(t.departFrom);
        const to = toDateInputValue(t.departTo);
        return (
          <li key={t.id} className="bg-card grid gap-2 rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <Link href={`/panel/ture/${t.id}`} className="font-semibold hover:underline">
                {t.fromName} <ArrowRight className="inline size-4" aria-hidden /> {t.toName}
              </Link>
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-xs",
                  t.status === "OPEN" && "border-emerald-300 bg-emerald-50 text-emerald-800",
                  t.status === "BOOKED" && "border-brand bg-brand/10 text-brand",
                )}
              >
                {TRIP_STATUS_LABELS[t.status]}
              </span>
            </div>
            <p className="text-muted-foreground text-sm">
              {tripWindowLabel(from, to)}
              {t.timeFrom ? ` oko ${t.timeFrom}` : ""} ·{" "}
              {t.freeSpace === "FULL"
                ? "ceo kombi"
                : `slobodno ${String(t.freeVolumeM3).replace(".", ",")} m³`}
              {t.vehicle ? ` · ${t.vehicle.name}` : ""} · {tripPriceLabel(t, formatRsd)}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/panel/ture/${t.id}`} className="text-brand text-sm underline">
                {t._count.requests} {plural(t._count.requests, ["upit", "upita", "upita"])} sa ove
                ture
              </Link>
              <TripActions
                companyId={company.companyId}
                tripId={t.id}
                canCancel={t.status === "OPEN" || t.status === "BOOKED"}
                canReopen={canReopen({ status: t.status, departTo: to }, today)}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Prazne ture</h1>
        <Button asChild>
          <Link href="/panel/ture/nova">
            <Plus className="size-4" aria-hidden /> Nova tura
          </Link>
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">
        Vraćate se prazni? Objavite turu i klijenti na toj relaciji dobiće jeftiniji prevoz. Upiti
        sa ture stižu samo vama, a ponuda je unapred popunjena cenom ture.
      </p>
      {active.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <Route className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">Nemate otvorenih tura.</p>
        </div>
      ) : (
        list(active)
      )}
      {past.length ? (
        <section className="grid gap-2">
          <h2 className="font-semibold">Ranije ture</h2>
          {list(past)}
        </section>
      ) : null}
    </div>
  );
}
