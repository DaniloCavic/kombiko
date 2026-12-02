import type { Metadata } from "next";

import { VehicleForm } from "@/components/company/vehicle-form";
import { requireActiveCompany } from "@/lib/permissions";

export const metadata: Metadata = { title: "Novo vozilo" };

export default async function NewVehiclePage() {
  const { company } = await requireActiveCompany("/panel/vozila/novo");
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Novo vozilo</h1>
      <div className="bg-card rounded-xl border p-4 sm:p-6">
        <VehicleForm companyId={company.companyId} />
      </div>
    </div>
  );
}
