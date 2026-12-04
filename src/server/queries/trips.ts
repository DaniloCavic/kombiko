import "server-only";

import { db } from "@/lib/db";

export async function tripVehicleOptions(companyId: string) {
  const vehicles = await db.vehicle.findMany({
    where: { companyId, isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, plate: true },
  });
  return vehicles.map((v) => ({ id: v.id, name: v.plate ? `${v.name} (${v.plate})` : v.name }));
}
