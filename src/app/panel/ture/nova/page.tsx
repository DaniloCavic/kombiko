import type { Metadata } from "next";

import { TripForm } from "@/components/trips/trip-form";
import { addDays, todayInBelgrade } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { tripVehicleOptions } from "@/server/queries/trips";

export const metadata: Metadata = { title: "Nova tura" };

export default async function NewTripPage() {
  const { company } = await requireActiveCompany("/panel/ture/nova");
  const vehicles = await tripVehicleOptions(company.companyId);
  const tomorrow = addDays(todayInBelgrade(), 1);
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Nova prazna tura</h1>
      <div className="bg-card rounded-xl border p-4 sm:p-6">
        <TripForm
          companyId={company.companyId}
          vehicles={vehicles}
          initial={{
            from: undefined as never,
            to: undefined as never,
            departFrom: tomorrow,
            departTo: tomorrow,
            timeFrom: "",
            vehicleId: vehicles[0]?.id ?? null,
            freeSpace: "FULL",
            freeVolumeM3: null,
            maxDetourKm: 20,
            priceType: "FIXED",
            fixedPrice: null,
            discountPct: null,
            note: "",
          }}
        />
      </div>
    </div>
  );
}
