import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { TripActions } from "@/components/trips/trip-actions";
import { TripForm } from "@/components/trips/trip-form";
import { TRIP_STATUS_LABELS } from "@/components/trips/trip-status";
import { db } from "@/lib/db";
import { formatDateOnly, toDateInputValue, todayInBelgrade } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { canReopen, tripWindowLabel } from "@/lib/return-trips";
import { tripVehicleOptions } from "@/server/queries/trips";

export const metadata: Metadata = { title: "Prazna tura" };

export default async function TripPage({ params }: PageProps<"/panel/ture/[id]">) {
  const { company } = await requireActiveCompany("/panel/ture");
  const { id } = await params;
  const trip = await db.returnTrip.findFirst({
    where: { id, companyId: company.companyId },
    include: {
      requests: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          date: true,
          status: true,
          serviceType: { select: { name: true } },
        },
      },
    },
  });
  if (!trip) notFound();
  const vehicles = await tripVehicleOptions(company.companyId);
  const from = toDateInputValue(trip.departFrom);
  const to = toDateInputValue(trip.departTo);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {trip.fromName} → {trip.toName}
        </h1>
        <p className="text-muted-foreground">
          {tripWindowLabel(from, to)} · {TRIP_STATUS_LABELS[trip.status]}
        </p>
      </div>
      <TripActions
        companyId={company.companyId}
        tripId={trip.id}
        canCancel={trip.status === "OPEN" || trip.status === "BOOKED"}
        canReopen={canReopen({ status: trip.status, departTo: to }, todayInBelgrade())}
      />

      <section className="grid gap-2">
        <h2 className="font-semibold">Upiti sa ove ture</h2>
        {trip.requests.length ? (
          <ul className="bg-card divide-y rounded-xl border">
            {trip.requests.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/panel/upiti/${r.id}`}
                  className="hover:bg-muted/50 flex justify-between gap-2 p-3 text-sm"
                >
                  <span>{r.serviceType.name}</span>
                  <span className="text-muted-foreground">{formatDateOnly(r.date)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">Još nema upita.</p>
        )}
      </section>

      {trip.status === "OPEN" ? (
        <section className="bg-card rounded-xl border p-4 sm:p-6">
          <h2 className="mb-4 font-semibold">Izmena ture</h2>
          <TripForm
            companyId={company.companyId}
            tripId={trip.id}
            vehicles={vehicles}
            initial={{
              from: { name: trip.fromName, lat: trip.fromLat, lng: trip.fromLng },
              to: { name: trip.toName, lat: trip.toLat, lng: trip.toLng },
              departFrom: from,
              departTo: to,
              timeFrom: trip.timeFrom ?? "",
              vehicleId: trip.vehicleId,
              freeSpace: trip.freeSpace,
              freeVolumeM3: trip.freeVolumeM3,
              maxDetourKm: trip.maxDetourKm,
              priceType: trip.priceType,
              fixedPrice: trip.fixedPrice,
              discountPct: trip.discountPct,
              note: trip.note ?? "",
            }}
          />
        </section>
      ) : null}
    </div>
  );
}
