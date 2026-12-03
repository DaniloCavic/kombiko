import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { VehicleForm } from "@/components/company/vehicle-form";
import { db } from "@/lib/db";
import { toDateInputValue } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { cmToM } from "@/lib/validation/vehicle";

export const metadata: Metadata = { title: "Vozilo" };

export default async function EditVehiclePage({ params }: PageProps<"/panel/vozila/[id]">) {
  const { company } = await requireActiveCompany("/panel/vozila");
  const { id } = await params;
  // Vozilo se traži samo u aktivnoj firmi – tuđe vozilo daje 404.
  const vehicle = await db.vehicle.findFirst({
    where: { id, companyId: company.companyId },
    include: { documents: { orderBy: { expiresAt: "asc" } } },
  });
  if (!vehicle) notFound();

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">{vehicle.name}</h1>
      <div className="bg-card rounded-xl border p-4 sm:p-6">
        <VehicleForm
          companyId={company.companyId}
          vehicleId={vehicle.id}
          initial={{
            name: vehicle.name,
            plate: vehicle.plate ?? "",
            payloadKg: vehicle.payloadKg,
            volumeM3: vehicle.volumeM3 ?? "",
            lengthM: cmToM(vehicle.lengthCm),
            widthM: cmToM(vehicle.widthCm),
            heightM: cmToM(vehicle.heightCm),
            bodyType: vehicle.bodyType,
            hasLift: vehicle.hasLift,
            isRefrigerated: vehicle.isRefrigerated,
            isActive: vehicle.isActive,
            photos: vehicle.photos,
            documents: vehicle.documents.map((d) => ({
              type: d.type,
              label: d.label ?? "",
              expiresAt: toDateInputValue(d.expiresAt),
            })),
          }}
        />
      </div>
    </div>
  );
}
